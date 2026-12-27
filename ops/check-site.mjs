// Checks a running site from the outside, without a browser: node ops/check-site.mjs http://127.0.0.1:3002
// Used by release.sh before and after switching. Ends with 1 when something is wrong.
import { readFileSync } from 'node:fs';

const base = (process.argv[2] ?? 'http://127.0.0.1:3001').replace(/\/$/, '');
const PUBLIC = 'https://autovibe.es';
const LANGUAGES = ['es', 'en', 'uk', 'ru'];
const OFFERS = ['suscripcion', 'compra', 'empresas'];
const TEXT_PAGES = ['suscripcion', 'suscripcion/requisitos', 'alquiler-coche-por-meses/valencia'];
const AGENTS = [
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
  'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
];
const problems = [];
const problem = (text) => problems.push(text);
const get = (path, agent = AGENTS[0]) => fetch(base + path, { redirect: 'manual', headers: { 'user-agent': agent } });
const all = (text, pattern) => [...text.matchAll(pattern)].map((m) => m[1]);

async function inGroups(items, size, work) {
  const queue = [...items];
  await Promise.all(Array.from({ length: size }, async () => { for (let item; (item = queue.shift()) !== undefined; ) await work(item); }));
}

const sitemap = await (await get('/sitemap.xml')).text();
const addresses = all(sitemap, /<loc>([^<]+)<\/loc>/g);
if (addresses.length < 32) problem(`the sitemap has only ${addresses.length} addresses`);
const pages = new Map();
const pictures = new Set();

await inGroups(addresses, 8, async (address) => {
  const path = address.slice(PUBLIC.length) || '/';
  for (const [n, agent] of AGENTS.entries()) {
    const answer = await get(path, agent);
    const html = await answer.text();
    if (answer.status !== 200) { problem(`${path} answers ${answer.status}`); continue; }
    const head = html.slice(0, html.indexOf('</head>'));
    const canonical = all(html, /<link rel="canonical" href="([^"]+)"/g);
    if (canonical.length !== 1 || !head.includes('rel="canonical"') || canonical[0].replace(/\/$/, '') !== address.replace(/\/$/, '')) problem(`${path}: canonical ${canonical.join(', ') || 'missing'}`);
    const languages = all(head, /<link rel="alternate" hrefLang="([^"]+)"/gi);
    if (languages.join() !== [...LANGUAGES, 'x-default'].join()) problem(`${path}: language links ${languages.join() || 'missing'}`);
    if (!/<title>[^<]{5,}<\/title>/.test(head)) problem(`${path}: no title in the head`);
    if (/<meta name="robots"[^>]*noindex/.test(html)) problem(`${path}: closed to search engines`);
    if (/strapi|api\.autovibe\.es|localhost:1337/i.test(html)) problem(`${path}: names Strapi or its address`);
    if (n === 0) {
      pages.set(path, html);
      // The sizes that phones and usual screens ask for. Asking once also prepares them for the first visitor
      all(html, /(\/_next\/image\?url=[^ "]*media%2Fcars[^ "]*&amp;w=(?:640|828|1200)&amp;q=\d+)/g).forEach((p) => pictures.add(p.replaceAll('&amp;', '&')));
    }
  }
});

const oldCovers = readFileSync(new URL('../tests/fixtures/old-priced-covers.txt', import.meta.url), 'utf8').trim().split('\n').map((file) => file.split('/').at(-1));
for (const [path, html] of pages) for (const file of oldCovers) if (html.includes(file)) problem(`${path}: names ${file}, a cover with an old painted price`);

for (const language of LANGUAGES) for (const offer of OFFERS) {
  const list = pages.get(`/${language}/${offer}`) ?? '';
  const offered = [...pages.keys()].filter((path) => path.startsWith(`/${language}/${offer}/cars/`));
  const linked = new Set(all(list, /href="([^"]+)"/g).filter((href) => href.includes('/cars/')));
  for (const path of offered) if (!linked.has(path)) problem(`/${language}/${offer} does not link ${path}`);
  for (const path of linked) if (!offered.includes(path)) problem(`/${language}/${offer} links ${path}, which is not on offer`);
  // The price on a cover is the price of the car page. Per day it is without VAT, and the cover says so in the words of the page
  const cards = all(list, /(<a [^>]*href="[^"]*\/cars\/\d+"[^]*?<\/a>)/g);
  for (const card of offer === 'compra' ? [] : cards) {
    const path = card.match(/href="([^"]+)"/)[1];
    const onCover = Number(card.match(/class="cover-price-amount"[^>]*>€(\d+)\//)?.[1]);
    const onPage = Number(pages.get(path)?.match(/"offers":\{[^}]*?"price":(\d+)/)?.[1]);
    if (!onCover || onCover !== onPage) problem(`${path}: the cover says ${onCover}, the page ${onPage}`);
    const tax = card.match(/class="cover-price-tax"[^>]*>([^<]+)</)?.[1];
    if (offer === 'empresas' ? !tax || !pages.get(path)?.includes(`>${tax}<`) : tax) problem(`${path}: the cover says "${tax ?? 'nothing'}" about VAT, unlike the page`);
  }
  const missing = await get(`/${language}/${offer}/cars/999999`);
  const text = await missing.text();
  if (missing.status !== 404 || !text.includes(`<html lang="${language}"`) || !/<h1/.test(text)) problem(`missing car, ${language} ${offer}: answers ${missing.status} or without a page in its language`);
}

// The text pages: one first heading, and every answer of the page data stands in the first HTML as visible text
const plain = (html) => html.replace(/<script[^]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replaceAll('&#x27;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&').replace(/\s+/g, ' ');
for (const language of LANGUAGES) for (const page of TEXT_PAGES) {
  const path = `/${language}/${page}`;
  const html = pages.get(path);
  if (!html) { problem(`${path} is not in the sitemap`); continue; }
  if (all(html, /(<h1)/g).length !== 1) problem(`${path}: not exactly one first heading`);
  const data = all(html, /<script type="application\/ld\+json">([^]*?)<\/script>/g).map((text) => JSON.parse(text));
  const answers = data.find((d) => d['@type'] === 'FAQPage')?.mainEntity ?? [];
  if (!answers.length) problem(`${path}: no questions in the page data`);
  const text = plain(html);
  for (const { name, acceptedAnswer } of answers) if (!text.includes(name) || !text.includes(acceptedAnswer.text)) problem(`${path}: "${name}" is not on the page as in the page data`);
  for (const car of new Set(all(html, /href="([^"]+\/cars\/[^"]+)"/g))) if (!pages.has(car)) problem(`${path} links ${car}, which is not on offer`);
}

await inGroups(pictures, 4, async (path) => {
  const answer = await get(path);
  const size = (await answer.arrayBuffer()).byteLength;
  if (answer.status !== 200 || size < 500) problem(`picture ${path} answers ${answer.status}, ${size} bytes`);
});

for (const text of problems.sort()) console.error(`- ${text}`);
console.log(`${addresses.length} addresses, ${pictures.size} pictures, ${problems.length} problems`);
process.exit(problems.length ? 1 : 0);
