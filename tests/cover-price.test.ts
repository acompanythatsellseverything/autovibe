import fs from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import sitemap from '@/app/sitemap';
import CarCard from '@/components/CarCard';
import CarDisplayCard from '@/components/CarDisplayCard';
import { cardData, carsFor, publishedCars } from '@/lib/cars/catalogue';
import { coverPrice } from '@/lib/cars/cover-price';
import { dailyPrice, monthlyPrice } from '@/lib/cars/prices';
import { OFFERS } from '@/lib/cars/schema.mjs';
import type { Car, Offer } from '@/lib/cars/types';
import { I18nProvider } from '@/lib/i18n/context';
import { locales, type Locale } from '@/lib/i18n/locales';
import { browserMessages, translator } from '@/lib/i18n/messages';
import { carJsonLd, carPageMetadata } from '@/lib/seo';
import { exampleCar } from './fixtures/example-car';

vi.mock('next/font/google', () => ({ Zen_Dots: () => ({ variable: 'zen-dots' }), Unbounded: () => ({ variable: 'unbounded' }) }));
vi.mock('next/image', () => ({ default: ({ src, alt }: { src: string; alt: string }) => createElement('img', { src, alt }) }));
vi.mock('next/navigation', () => ({ usePathname: () => '/es', useRouter: () => ({}) }));

const oldFiles = fs.readFileSync('tests/fixtures/old-priced-covers.txt', 'utf8').trim().split('\n');
const render = (locale: Locale, element: React.ReactElement) =>
  renderToStaticMarkup(createElement(I18nProvider, { locale, messages: browserMessages(locale) } as React.ComponentProps<typeof I18nProvider>, element));
const listCard = (car: Car, offer: Offer, locale: Locale = 'es') => render(locale, createElement(CarDisplayCard, { car: cardData(car, offer, locale), offer }));
/** What a reader or a search engine finds: text only, no attributes. */
const textOf = (html: string) => html.replace(/<[^>]+>/g, ' ');
const euros = (html: string) => [...textOf(html).matchAll(/€(\d+)/g)].map((m) => Number(m[1]));
const jsonLdPrice = (car: Car, offer: Offer) => JSON.parse(carJsonLd(car, offer, 'es')).offers.price;

describe('price on the covers', () => {
  it('is the price of the subscription page, for every car', () => {
    for (const car of carsFor('suscripcion')) {
      expect(euros(listCard(car, 'suscripcion')), `car ${car.id}`).toEqual([monthlyPrice(car.prices, '12+', 800)]);
      expect(jsonLdPrice(car, 'suscripcion'), `car ${car.id}`).toBe(monthlyPrice(car.prices, '12+', 800));
    }
  });
  it('is the daily price with VAT, as in the price filter; the business page shows the same price without VAT', () => {
    for (const car of carsFor('empresas')) {
      const [onCover, ...more] = euros(listCard(car, 'empresas'));
      expect(more).toEqual([]);
      expect(onCover, `car ${car.id}`).toBe(car.prices.dailyInclVat);
      expect(jsonLdPrice(car, 'empresas'), `car ${car.id}`).toBe(dailyPrice(onCover));
    }
  });
  it('is not on the covers of cars for sale', () => {
    for (const car of carsFor('compra')) expect(listCard(car, 'compra')).not.toMatch(/€|cover-price/);
  });
  it('follows the car record', () => {
    const car = exampleCar();
    car.prices = { ...car.prices, subscriptionBase: 1234, subscriptionDiscount: 34, dailyInclVat: 77 };
    expect(euros(listCard(car, 'suscripcion'))).toEqual([1200]);
    expect(jsonLdPrice(car, 'suscripcion')).toBe(1200);
    expect(euros(listCard(car, 'empresas'))).toEqual([77]);
    expect(jsonLdPrice(car, 'empresas')).toBe(64);
  });
  it.each([
    ['es', 'desde', '€859/mes', '€120/día'],
    ['en', 'from', '€859/month', '€120/day'],
    ['uk', 'від', '€859/місяць', '€120/день'],
    ['ru', 'от', '€859/месяц', '€120/день'],
  ] as const)('is written in the language of the page: %s', (locale, from, month, day) => {
    const t = translator(locale);
    expect(coverPrice(859, 'suscripcion', t)).toMatchObject({ from, amount: month });
    expect(coverPrice(120, 'empresas', t)).toMatchObject({ from, amount: day });
  });
  it('gets smaller letters when it is long, so that it stays inside the picture', () => {
    const t = translator('uk');
    const short = coverPrice(859, 'suscripcion', translator('es'))!;
    const long = coverPrice(1200, 'suscripcion', t)!;
    expect(short.size).toBe(9.4);
    expect(long.size).toBeLessThan(short.size);
    // 0.85 em is the widest average letter measured in the browser
    for (const locale of locales) for (const offer of ['suscripcion', 'empresas'] as const) for (const price of [45, 120, 9999]) {
      const { amount, size } = coverPrice(price, offer, translator(locale))!;
      expect(amount.length * 0.85 * size, amount).toBeLessThan(82);
    }
  });
  it('is read once on the page with all cars, where the card names it below the picture', () => {
    for (const locale of locales) for (const car of carsFor('suscripcion')) {
      const html = render(locale, createElement(CarCard, { car: { ...cardData(car, 'suscripcion', locale), location: car.location } }));
      expect(euros(html)).toEqual([car.prices.subscriptionBase! - car.prices.subscriptionDiscount]);
      expect(html).toContain(`data-text="${coverPrice(cardData(car, 'suscripcion', locale).price, 'suscripcion', translator(locale))!.amount}"`);
    }
  });
});

describe('old covers with a painted price', () => {
  it('are kept as files', () => {
    expect(oldFiles).toHaveLength(42);
    for (const file of oldFiles) expect(fs.existsSync(file), file).toBe(true);
  });
  it('are named in no record, card, preview picture, page data or sitemap', () => {
    const published = [
      ...fs.readdirSync('content/cars').map((file) => fs.readFileSync(`content/cars/${file}`, 'utf8')),
      ...publishedCars().flatMap((car) => OFFERS.flatMap((offer) => locales.flatMap((l) => [listCard(car, offer, l), JSON.stringify(carPageMetadata(car, offer, l)), carJsonLd(car, offer, l)]))),
      JSON.stringify(sitemap()),
      fs.readFileSync('public/llms.txt', 'utf8'),
    ].join('\n');
    for (const file of oldFiles) expect(published.includes(file.split('/').at(-1)!), file).toBe(false);
  });
});
