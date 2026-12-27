// Takes the finished texts of the four pages over from the writer's files: node scripts/texts.mjs <folder with the TSV files>
// Writes content/pages.json and the facts and guides in public/llms.txt. Changes no word. Run it again after every change of a text.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { checkPages } from '../lib/pages/schema.mjs';

/** @typedef {import('../lib/pages/schema.mjs').PageName} PageName */

const FILES = /** @type {const} */ ({ requisitos: '1-requisitos.tsv', suscripcion: '2-suscripcion.tsv', valencia: '3-valencia.tsv', home: '4-home.tsv' });
const PATHS = { requisitos: '/suscripcion/requisitos', suscripcion: '/suscripcion', valencia: '/alquiler-coche-por-meses/valencia', home: '/' };
const LANGUAGES = ['es', 'en', 'uk', 'ru'];
const HEADER = 'key\tlanguage\ttext\tpromise_ids';

/** Sections with an address of their own: page, language, section. */
const ANCHORS = /** @type {Record<string, string>} */ ({ 'suscripcion es s3': 'sin-fianza' });
/** The section with the driver rule says what the customer brings. The jump link of /suscripcion leads there. */
export const WHAT_YOU_BRING = 'que-te-pedimos';
/** Sections whose list is a sequence of steps. */
const STEPS = ['requisitos es s5', 'requisitos en s4', 'requisitos ru s4', 'requisitos uk s4'];

/** Rows with the same key and language are the sentences of one text. */
function rowsOf(/** @type {string} */ file) {
  const [header, ...lines] = fs.readFileSync(file, 'utf8').split('\n').filter((line) => line.trim());
  if (header !== HEADER) throw new Error(`${file}: the first line must be the four column names`);
  /** @type {Map<string, Map<string, string>>} */
  const languages = new Map(LANGUAGES.map((l) => [l, new Map()]));
  lines.forEach((line, n) => {
    const [key, language, text, , ...more] = line.split('\t');
    const texts = languages.get(language);
    if (!texts || !key || !text || line.split('\t').length < 4 || more.length) throw new Error(`${file}, row ${n + 2}: not four columns with a known language`);
    const before = texts.get(key);
    texts.set(key, before ? `${before} ${text}` : text);
  });
  return languages;
}

/** The part of a call to action that one row holds. */
function ctaPart(/** @type {string} */ key, /** @type {string} */ text) {
  const [kind, href] = key.split(/:(.*)/);
  if (kind === 'button' && href) return { button: { href, text } };
  if (kind === 'inline' && href) {
    const parts = text.match(/^([^[\]]*)\[([^[\]]+)\]([^[\]]*)$/);
    if (parts) return { before: parts[1], link: { href, text: parts[2] }, after: parts[3] };
  }
  return ['line', 'heading'].includes(key) ? { [key]: text } : { [`cta.${key}`]: text };
}

/** One page in one language. */
function pageOf(/** @type {Map<string, string>} */ texts, /** @type {string} */ name) {
  /** @type {Record<string, any>} */
  const page = { sections: [], links: [] };
  /** @type {Map<string, any>} */
  const sections = new Map();
  for (const [key, text] of texts) {
    const [, ctaSection, ctaKey] = key.match(/^(s\d+)\.cta\.(.+)$/) ?? [];
    if (sections.has(ctaSection)) {
      const section = sections.get(ctaSection);
      const more = ctaPart(ctaKey, text);
      if (section.cta && Object.keys(more).some((k) => k in section.cta)) throw new Error(`${name} ${ctaSection}: two calls to action`);
      section.cta = { ...section.cta, ...more };
      continue;
    }
    const part = key.match(/^(s\d+)\.(h|answer|rule|p\d+|li\d+)$/);
    if (part) {
      const [, number, kind] = part;
      if (!sections.has(number)) sections.set(number, { ...(ANCHORS[`${name} ${number}`] && { id: ANCHORS[`${name} ${number}`] }), blocks: [] });
      const section = sections.get(number);
      if (kind === 'h') section.heading = text;
      else if (kind === 'answer') section.answer = text;
      else if (kind === 'rule') Object.assign(section, { rule: text, id: section.id ?? WHAT_YOU_BRING });
      else if (kind.startsWith('p')) section.blocks.push({ text });
      else if (section.blocks.at(-1)?.list) section.blocks.at(-1).list.push(text);
      else section.blocks.push({ list: [text], ...(STEPS.includes(`${name} ${number}`) && { steps: true }) });
    } else if (key.startsWith('link:')) page.links.push({ href: key.slice('link:'.length), text });
    else if (key.startsWith('list.')) page.list = { ...page.list, [key.slice('list.'.length)]: text };
    else page[key === 'button.whatsapp' ? 'button' : key] = text;
  }
  page.sections = [...sections.values()];
  return page;
}

const ctaTarget = (/** @type {NonNullable<import('../lib/pages/schema.mjs').Section['cta']>} */ cta) => ('link' in cta ? cta.link : cta.button).href;
/** Which call to action stands in which section: the same in all languages. */
const ctaKeys = (/** @type {import('../lib/pages/schema.mjs').Section[]} */ sections) => sections.map(({ cta }, n) => (cta ? `s${n + 1} ${Object.keys(cta)} ${ctaTarget(cta)}` : '')).filter(Boolean).join('\n');

/** All texts, checked. `updated` is still the same day for all. */
export function readTexts(/** @type {string} */ folder, day = '2000-01-01') {
  const pages = checkPages(
    Object.fromEntries(
      Object.entries(FILES).map(([name, file]) => {
        const languages = rowsOf(path.join(folder, file));
        return [name, Object.fromEntries(LANGUAGES.map((l) => [l, { updated: day, ...pageOf(languages.get(l) ?? new Map(), `${name} ${l}`) }]))];
      }),
    ),
  );
  for (const [name, languages] of Object.entries(pages)) for (const [language, { links, sections }] of Object.entries(languages)) {
    if (ctaKeys(sections) !== ctaKeys(languages.es.sections)) throw new Error(`${name} ${language}: other calls to action than in Spanish`);
    const targets = sections.flatMap(({ cta }) => (cta ? [ctaTarget(cta)] : [])).filter((href) => href !== 'whatsapp');
    for (const href of [...links.map((l) => l.href), ...targets]) {
      const [address, id] = href.split('#');
      const target = /** @type {PageName | undefined} */ (Object.keys(PATHS).find((page) => PATHS[/** @type {PageName} */ (page)] === address));
      if (!target) throw new Error(`${name} ${language}: the link to ${href} leads to none of the four pages`);
      if (id && !pages[target][/** @type {'es'} */ (language)].sections.some((s) => s.id === id)) throw new Error(`${name} ${language}: ${href} leads to a section that is not there`);
    }
  }
  return pages;
}

/** Writes both files. A page and language keeps its day as long as its texts are the same. */
export function importTexts(/** @type {string} */ folder, /** @type {string} */ root, /** @type {string} */ today) {
  const file = path.join(root, 'content/pages.json');
  const before = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  const pages = readTexts(folder, today);
  /** @type {string[]} */
  const changed = [];
  for (const [name, languages] of Object.entries(pages)) for (const [language, page] of Object.entries(languages)) {
    const old = before[name]?.[language];
    if (old && isDeepStrictEqual({ ...page, updated: old.updated }, old)) page.updated = old.updated;
    else changed.push(`${name} ${language}`);
  }
  const addition = fs.readFileSync(path.join(folder, 'llms-addition.txt'), 'utf8').trim();
  const llmsFile = path.join(root, 'public/llms.txt');
  const llms = fs.readFileSync(llmsFile, 'utf8');
  const end = llms.indexOf('## Languages');
  const start = llms.indexOf(addition.split('\n')[0]);
  if (end < 0) throw new Error('public/llms.txt has no part "## Languages", before which the new part belongs');
  fs.writeFileSync(file, `${JSON.stringify(pages, null, 2)}\n`);
  fs.writeFileSync(llmsFile, `${llms.slice(0, start < 0 ? end : start)}${addition}\n\n${llms.slice(end)}`);
  return changed;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  const folder = process.argv[2];
  if (!folder) {
    console.error('Name the folder with the TSV files: node scripts/texts.mjs <folder>');
    process.exit(1);
  }
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
  const changed = importTexts(folder, path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), today);
  console.log(changed.length ? `Changed: ${changed.join(', ')}` : 'Nothing has changed');
}
