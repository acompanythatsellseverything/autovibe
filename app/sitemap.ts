import type { MetadataRoute } from 'next';
import { allCars, publishedCars } from '@/lib/cars/catalogue';
import { OFFERS } from '@/lib/cars/schema.mjs';
import type { Car, Offer } from '@/lib/cars/types';
import { locales, localizedPath, type Locale } from '@/lib/i18n/locales';
import { pageTexts, type PageName } from '@/lib/pages/texts';
import { SITE_URL } from '@/lib/seo';

type Entry = MetadataRoute.Sitemap[number];

/** Day of the last real change of a car page in one language. */
const changed = (car: Car, locale: Locale) => [car.updated, car.texts[locale].updated ?? '', car.removal?.date ?? ''].sort().at(-1)!;

/** A list changed when one of its cars was last changed, added or taken off. */
const latest = (offer: Offer) => (locale: Locale) => allCars().filter((car) => car.offers[offer]).map((car) => changed(car, locale)).sort().at(-1);

/** Day of the last text change of a page, or of its cars where they changed later. */
const written = (page: PageName, cars?: (locale: Locale) => string | undefined) => (locale: Locale) => [pageTexts(page, locale).updated, cars?.(locale) ?? ''].sort().at(-1);

function entries(path: string, priority: number, changeFrequency: Entry['changeFrequency'], date?: (locale: Locale) => string | undefined): Entry[] {
  const languages = Object.fromEntries(locales.map((l) => [l, SITE_URL + localizedPath(path, l)]));
  return locales.map((l) => {
    const lastModified = date?.(l);
    return { url: languages[l], ...(lastModified && { lastModified }), changeFrequency, priority, alternates: { languages } };
  });
}

/** All pages in four languages. Dates come from the car records and the page texts; pages without a recorded change have none. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...entries('/', 1.0, 'weekly'),
    ...entries('/suscripcion', 0.9, 'daily', written('suscripcion', latest('suscripcion'))),
    ...entries('/suscripcion/requisitos', 0.8, 'monthly', written('requisitos')),
    ...entries('/alquiler-coche-por-meses/valencia', 0.8, 'daily', written('valencia', latest('suscripcion'))),
    ...entries('/compra', 0.9, 'daily', latest('compra')),
    ...entries('/empresas', 0.9, 'weekly', latest('empresas')),
    ...entries('/cars', 0.8, 'daily', latest('suscripcion')),
    ...entries('/el-club', 0.6, 'monthly'),
    ...entries('/privacy-policy', 0.2, 'yearly'),
    ...entries('/terms-and-conditions', 0.2, 'yearly'),
    ...publishedCars().flatMap((car) => OFFERS.filter((offer) => car.offers[offer]).flatMap((offer) => entries(`/${offer}/cars/${car.id}`, 0.7, 'weekly', (l) => changed(car, l)))),
  ];
}
