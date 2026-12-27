import fs from 'node:fs';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { Metadata } from 'next';
import { cardsFor, carsFor, cheapestCards } from '@/lib/cars/catalogue';
import { monthlyPrice } from '@/lib/cars/prices';
import { I18nProvider } from '@/lib/i18n/context';
import { locales, type Locale } from '@/lib/i18n/locales';
import { browserMessages, translator } from '@/lib/i18n/messages';
import { CAR_LIST_ID, toCars } from '@/lib/pages/car-links';
import { pageTexts, type PageName, type Section } from '@/lib/pages/texts';

const now = vi.hoisted(() => ({ locale: 'es' }));
vi.mock('next/root-params', () => ({ locale: async () => now.locale }));
vi.mock('next/font/google', () => ({ Zen_Dots: () => ({ variable: 'zen-dots' }), Unbounded: () => ({ variable: 'unbounded' }) }));
vi.mock('next/image', async (original) => ({ ...(await original<object>()), default: ({ src, alt }: { src: string; alt: string }) => createElement('img', { src, alt }) }));
vi.mock('next/navigation', () => ({ usePathname: () => '/es', useRouter: () => ({}) }));

type PageFile = { default: () => Promise<ReactElement>; generateMetadata: () => Promise<Metadata> };
const FILES: Record<PageName | 'compra' | 'empresas', () => Promise<unknown>> = {
  requisitos: () => import('@/app/[locale]/suscripcion/requisitos/page'),
  suscripcion: () => import('@/app/[locale]/suscripcion/page'),
  valencia: () => import('@/app/[locale]/alquiler-coche-por-meses/valencia/page'),
  home: () => import('@/app/[locale]/page'),
  compra: () => import('@/app/[locale]/compra/page'),
  empresas: () => import('@/app/[locale]/empresas/page'),
};
const PATHS: Record<PageName, string> = { requisitos: '/suscripcion/requisitos', suscripcion: '/suscripcion', valencia: '/alquiler-coche-por-meses/valencia', home: '/' };
const PAGES = Object.keys(PATHS) as PageName[];

async function open(page: keyof typeof FILES, locale: Locale) {
  now.locale = locale;
  const file = (await FILES[page]()) as PageFile;
  const html = renderToStaticMarkup(createElement(I18nProvider, { locale, messages: browserMessages(locale) } as React.ComponentProps<typeof I18nProvider>, await file.default()));
  return { html, head: await file.generateMetadata(), text: textOf(html), data: jsonLd(html) };
}
const decode = (s: string) => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const textOf = (html: string) => decode(html.replace(/<script[^]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
type Data = { '@type': string; [key: string]: unknown };
const jsonLd = (html: string): Data[] => [...html.matchAll(/<script type="application\/ld\+json">([^]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
type Question = { name: string; acceptedAnswer: { text: string } };
const questions = (data: Data[]) => (data.find((d) => d['@type'] === 'FAQPage')?.mainEntity ?? []) as Question[];

const each = PAGES.flatMap((page) => locales.map((locale) => [page, locale] as const));

/** The ordered wording. No letter may change. */
const W: Record<Locale, string> = {
  es: 'Para empezar, mándanos una foto de tu carnet de conducir y de tu DNI, TIE o pasaporte. Si va a conducir alguien más, añade su carnet. No te pedimos fianza, nómina ni ningún otro justificante de ingresos: ese riesgo lo asumimos nosotros.',
  en: "To get started, send us a photo of your driving licence and of your passport, DNI or TIE. If someone else will drive too, add their licence. We don't ask for a deposit, payslips or any other proof of income: that risk is ours.",
  ru: 'Для начала пришлите фото водительских прав и паспорта, DNI или TIE. Если за руль будет садиться кто-то ещё, добавьте и его права. Депозит мы не берём, справки о доходах и зарплате не просим: этот риск мы берём на себя.',
  uk: 'Для початку надішліть фото посвідчення водія та паспорта, DNI або TIE. Якщо за кермо сідатиме ще хтось, додайте і його посвідчення. Депозиту ми не беремо, довідок про доходи чи зарплату не просимо: цей ризик ми беремо на себе.',
};
const DEPOSIT = /deposit|fianza|depósito|депозит/i;

/** Rules 3 to 7 of the briefs. */
const FORBIDDEN = new RegExp([
  String.raw`\b(never|nobody|no one|always|nunca|jamás|nadie|siempre)\b|guarant|garanti|никогда|никто|всегда|гарант|ніколи|ніхто|завжди`,
  String.raw`normal(ly|mente)|\busually\b|обычно|зазвичай|single case|casos puntuales|algún caso|отдельных случа|окремих випадк`,
  String.raw`без документ|sin papeles|no papers|without papers|sin document|no documents|no paperwork|без бумаг|без паперів|sin papeleo`,
  String.raw`nacionalidad|nationalit|гражданств|громадянств|национальн|національн|ucranian|ukrainian|russian|русских|украинц|українц|росіян`,
  String.raw`asistencia|assistance|a domicilio|deliver|доставк|reseñas|reviews|отзыв|відгук|minutos|minutes|минут|хвилин`,
  String.raw`te aceptamos|you qualify|you will be accepted|вам одобрят|вас приймуть|\bbastan?\b|that is enough|достаточно|достатньо`,
  String.raw`asnef|\brai\b|credit|crediti|кредитн|tarjeta|\bcard\b|\bкарт[аыуо]|картк|transferencia|bank transfer|efectivo|\bcash\b|наличн|готівк`,
  String.raw`cuenta bancaria|bank account|банковск|банківськ|\biban\b|carnet extranjero|foreign licen|international permit|иностранн\S+ прав`,
  String.raw`seguro|insurance|страхов|страхув|€|\beuros?\b|евро|євро|precio desde|price from|цена от|ціна від|approved|aprobad|одобр|схвал`,
  String.raw`two documents|dos documentos|два документ|sin permanencia|no minimum term|без минимального срока|без мінімального строку`,
].join('|'), 'i');

describe.each(each)('page %s in %s', (page, locale) => {
  const texts = pageTexts(page, locale);

  it('has one first heading, and title and description as delivered', async () => {
    const { html, head } = await open(page, locale);
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(textOf(html.match(/<h1[^]*?<\/h1>/)![0]).trim()).toBe(texts.h1 ?? translator(locale)('home.hero.title'));
    expect(head.title).toBe(texts.title);
    expect(head.description).toBe(texts.description);
  });
  it('names itself as the address and all languages', async () => {
    const { head } = await open(page, locale);
    const at = (l: Locale) => `https://autovibe.es${page === 'home' ? (l === 'es' ? '/' : `/${l}`) : `/${l}${PATHS[page]}`}`;
    expect(head.alternates).toEqual({ canonical: at(locale), languages: { es: at('es'), en: at('en'), uk: at('uk'), ru: at('ru'), 'x-default': at('es') } });
  });
  it('shows every delivered text without a browser', async () => {
    const { text, html } = await open(page, locale);
    const { sections, links, opening, jump, crumb, button } = texts;
    const all = [opening, jump, crumb, button, texts.list?.note, ...links.map((l) => l.text), ...sections.flatMap((s) => [s.heading, s.answer, s.rule, ...s.blocks.flatMap((b) => ('list' in b ? b.list : [b.text]))])];
    for (const part of all) if (part) expect(text).toContain(part);
    for (const { href } of links) expect(html).toContain(`href="/${locale}${page === 'requisitos' ? toCars(href) : href}"`);
  });
  it('differs from the Spanish texts', () => {
    if (locale === 'es') return;
    const strings = (value: unknown): string[] => (typeof value === 'string' ? (/\p{L}/u.test(value) ? [value] : []) : value && typeof value === 'object' ? Object.entries(value).flatMap(([k, v]) => (['href', 'id', 'updated'].includes(k) ? [] : strings(v))) : []);
    const spanish = new Set(strings(pageTexts(page, 'es')));
    expect(strings(texts).filter((s) => spanish.has(s))).toEqual([]);
  });
  it('keeps the rules for words', () => {
    const { updated, ...rest } = texts;
    expect(updated).toMatch(/^2\d{3}-\d\d-\d\d$/);
    expect(JSON.stringify(rest).match(FORBIDDEN)?.[0]).toBeUndefined();
  });
  it('has page data whose answers are the visible text, without a question on the deposit', async () => {
    const { data, text } = await open(page, locale);
    const found = questions(data);
    expect(found.map((q) => q.name)).toEqual(page === 'home' ? [] : texts.sections.filter((s) => s.heading.endsWith('?')).map((s) => s.heading));
    for (const q of found) {
      expect(text).toContain(q.name);
      expect(text).toContain(q.acceptedAnswer.text);
      expect(q.name).not.toMatch(DEPOSIT);
    }
    expect(JSON.stringify(data)).not.toMatch(/rating|"price|streetAddress|openingHours/i);
    if (page === 'home') return expect(data).toEqual([]);
    const trail = data.find((d) => d['@type'] === 'BreadcrumbList')!.itemListElement as { position: number; name: string; item: string }[];
    expect(trail.map((t) => t.position)).toEqual(trail.map((_, i) => i + 1));
    expect(trail).toHaveLength(page === 'requisitos' ? 3 : 2);
    expect(trail.at(-1)).toMatchObject({ name: texts.crumb ?? translator(locale)('header.suscripcion'), item: `https://autovibe.es/${locale}${PATHS[page]}` });
    expect(data.filter((d) => d['@type'] === 'Service')).toHaveLength(page === 'valencia' ? 1 : 0);
  });
  it('says the ordered wording once, word for word', async () => {
    const { text } = await open(page, locale);
    expect(text.split(W[locale])).toHaveLength(page === 'home' ? 1 : 2);
  });
  it('has the two new links in the footer', async () => {
    const { html } = await open(page, locale);
    const footer = html.slice(html.indexOf('<footer'));
    expect(footer).toContain(`href="/${locale}${PATHS.valencia}"`);
    expect(footer).toContain(`href="/${locale}${PATHS.requisitos}"`);
  });
});

describe('car lists', () => {
  const linked = (html: string) => [...html.matchAll(/href="\/\w\w\/(\w+)\/cars\/(\d+)"/g)].map((m) => Number(m[2])).sort((a, b) => a - b);
  const ids = (cars: { id: number }[]) => cars.map((c) => c.id).sort((a, b) => a - b);

  it.each(locales)('Valencia shows only cars from one month, with the price for one to three months: %s', async (locale) => {
    const { html } = await open('valencia', locale);
    const wanted = carsFor('suscripcion').filter((c) => c.location === 'Valencia' && c.prices.minMonths === 1);
    expect(wanted.length).toBeLessThan(carsFor('suscripcion').length);
    expect(linked(html)).toEqual(ids(wanted));
    for (const card of html.match(/<a [^>]*\/cars\/\d+"[^]*?<\/a>/g)!) {
      const car = wanted.find((c) => card.includes(`/cars/${c.id}"`))!;
      expect(Number(textOf(card).match(/€(\d+)/)![1]), car.name).toBe(monthlyPrice(car.prices, '1-3', 800));
    }
  });
  it('the subscription list is complete and keeps its second line and prices', async () => {
    for (const locale of locales) {
      const { html, text } = await open('suscripcion', locale);
      expect(linked(html)).toEqual(ids(carsFor('suscripcion')));
      expect(text).toContain(translator(locale)('pages.suscripcion.subtitle'));
      expect(html.indexOf('/cars/')).toBeLessThan(html.indexOf('<h2'));
      expect(html).toMatch(new RegExp(`href="#(${pageTexts('suscripcion', locale).sections.map((s) => s.id).filter(Boolean).join('|')})"`));
    }
  });
  it('/compra and /empresas keep heading, second line and no new text', async () => {
    for (const locale of locales) for (const offer of ['compra', 'empresas'] as const) {
      const { html, text, head, data } = await open(offer, locale);
      const t = translator(locale);
      expect(textOf(html.match(/<h1[^]*?<\/h1>/)![0]).trim()).toBe(t(`pages.${offer}.title`));
      expect(text).toContain(t(`pages.${offer}.subtitle`));
      expect(head.title).toBe(`${t(`pages.${offer}.title`)} | AutoVibe`);
      expect(html).not.toContain('<h2');
      expect(data).toEqual([]);
      expect(linked(html)).toEqual(ids(carsFor(offer)));
    }
  });
});

describe('Valencia without a matching car', () => {
  it('shows a link to all cars and no empty grid', async () => {
    const { default: MonthlyCars } = await import('@/components/MonthlyCars');
    const list = pageTexts('valencia', 'es').list!;
    const html = renderToStaticMarkup(createElement(I18nProvider, { locale: 'es', messages: browserMessages('es') } as React.ComponentProps<typeof I18nProvider>, createElement(MonthlyCars, { cars: [], ...list })));
    expect(html).toMatch(/<a [^>]*href="\/es\/suscripcion"/);
    expect(textOf(html)).toContain(list.empty);
    expect(textOf(html)).not.toContain(list.note);
    expect(html).not.toContain('grid');
  });
});

it('the section on no deposit has the address that the guide links to', async () => {
  const { html } = await open('suscripcion', 'es');
  expect(html).toMatch(/id="sin-fianza"[^>]*>\s*<h2[^>]*>Suscripción de coche sin fianza/);
});

it('the new texts are not sent to the browser with every page', () => {
  expect(JSON.stringify(browserMessages('es'))).not.toContain(pageTexts('requisitos', 'es').sections[0].answer);
  expect(fs.readFileSync('lib/i18n/translations.ts', 'utf8')).not.toContain(W.es.slice(0, 40));
});

it('llms.txt names the new pages in four languages', () => {
  const llms = fs.readFileSync('public/llms.txt', 'utf8');
  for (const l of locales) for (const page of ['requisitos', 'suscripcion', 'valencia'] as const) expect(llms).toContain(`https://autovibe.es/${l}${PATHS[page]}`);
});

describe('calls to action in the guide', () => {
  const button = { href: '/suscripcion', text: 'All cars' };
  const FORMS: Record<string, NonNullable<Section['cta']>> = {
    line: { line: 'Which car?', button },
    whatsapp: { line: 'A question?', button: { href: 'whatsapp', text: 'Ask' } },
    inline: { before: 'First ', link: { href: '/alquiler-coche-por-meses/valencia', text: 'see the cars' }, after: ', then write.' },
    heading: { heading: 'Which one?', button },
  };
  async function show(form: keyof typeof FORMS, locale: Locale = 'ru', cars = cheapestCards('suscripcion', locale, 3)) {
    const { default: TextSections } = await import('@/components/TextSections');
    const sections = [{ heading: 'Section', answer: 'Answer.', blocks: [{ text: 'Last paragraph.' }], cta: FORMS[form] }];
    return renderToStaticMarkup(createElement(I18nProvider, { locale, messages: browserMessages(locale) } as React.ComponentProps<typeof I18nProvider>, createElement(TextSections, { sections, cars })));
  }

  it.each(locales)('leads to the car list in the language of the page, below the last paragraph: %s', async (locale) => {
    const html = await show('line', locale);
    expect(html).toMatch(new RegExp(`<a [^>]*href="/${locale}/suscripcion#${CAR_LIST_ID}"[^>]*>All cars</a>`));
    expect(html.indexOf('Which car?')).toBeGreaterThan(html.indexOf('Last paragraph.'));
    expect(html).not.toContain('/cars/');
  });
  it('links the marked part of a sentence and nothing else', async () => {
    const html = await show('inline');
    expect(html).toMatch(new RegExp(`First <a [^>]*href="/ru/alquiler-coche-por-meses/valencia#${CAR_LIST_ID}"[^>]*>see the cars</a>, then write\\.`));
  });
  it('opens WhatsApp with the number of the site', async () => {
    expect(await show('whatsapp')).toMatch(/<a [^>]*href="https:\/\/api\.whatsapp\.com\/send\?phone=34613295610"[^>]*>Ask<\/a>/);
  });
  it('shows the three cheapest cars with the prices of the subscription list, and a line that is no heading', async () => {
    const html = await show('heading');
    const list = cardsFor('suscripcion', 'ru').sort((a, b) => a.price - b.price);
    const cards = html.match(/<a [^>]*\/cars\/\d+"[^]*?<\/a>/g)!;
    expect(cards).toHaveLength(3);
    cards.forEach((card, n) => {
      const car = list.find((c) => card.includes(`"/ru/suscripcion/cars/${c.id}"`))!;
      expect(car.price).toBe(list[n].price);
      expect(textOf(card)).toContain(`€${car.price}`);
    });
    expect(html).toMatch(/<p[^>]*>Which one\?<\/p>/);
    expect(html).toContain(`/suscripcion#${CAR_LIST_ID}"`);
  });
  it('without a car keeps only the button', async () => {
    const html = await show('heading', 'ru', []);
    expect(html).not.toContain('Which one?');
    expect(html).not.toContain('/cars/');
    expect(html).toContain('All cars');
  });
  it('the lists it leads to have the address', async () => {
    for (const page of ['suscripcion', 'valencia'] as const) {
      const { html } = await open(page, 'es');
      expect(html.split(`id="${CAR_LIST_ID}"`)).toHaveLength(2);
      expect(html.indexOf(`id="${CAR_LIST_ID}"`)).toBeLessThan(html.indexOf('href="/es/suscripcion/cars/'));
    }
  });
  it.each(locales)('every one of the delivered texts is on the page and none in the page data: %s', async (locale) => {
    const { html, text, data } = await open('requisitos', locale);
    for (const { cta } of pageTexts('requisitos', locale).sections) {
      if (!cta) continue;
      const parts = 'link' in cta ? [`${cta.before}${cta.link.text}${cta.after}`] : ['line' in cta ? cta.line : cta.heading, cta.button.text];
      for (const part of parts) {
        expect(textOf(html.replace(/<\/?a[^>]*>/g, ''))).toContain(part);
        expect(JSON.stringify(data)).not.toContain(part);
      }
    }
    expect(text).not.toMatch(/[[\]]/);
  });
});
