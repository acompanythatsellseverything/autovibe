import type { MetadataRoute } from 'next';
import { carsFor, publishedCars } from '@/lib/cars/catalogue';
import { OFFERS } from '@/lib/cars/schema.mjs';
import type { Car } from '@/lib/cars/types';
import { locales, localizedPath, type Locale } from '@/lib/i18n/locales';
import { SITE_URL } from '@/lib/seo';

type Entry = MetadataRoute.Sitemap[number];

/** Day of the last real change of a car page in one language. */
const changed = (car: Car, locale: Locale) => [car.updated, car.texts[locale].updated ?? ''].sort().at(-1)!;

/** A list changed when the car that was changed last did. */
const latest = (cars: Car[]) => (locale: Locale) => cars.map((car) => changed(car, locale)).sort().at(-1);

function entries(path: string, priority: number, changeFrequency: Entry['changeFrequency'], date?: (locale: Locale) => string | undefined): Entry[] {
  const languages = Object.fromEntries(locales.map((l) => [l, SITE_URL + localizedPath(path, l)]));
  return locales.map((l) => {
    const lastModified = date?.(l);
    return { url: languages[l], ...(lastModified && { lastModified }), changeFrequency, priority, alternates: { languages } };
  });
}

/** All pages in four languages. Dates come from the car records; pages without a recorded change have none. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...entries('/', 1.0, 'weekly'),
    ...entries('/suscripcion', 0.9, 'daily', latest(carsFor('suscripcion'))),
    ...entries('/compra', 0.9, 'daily', latest(carsFor('compra'))),
    ...entries('/empresas', 0.9, 'weekly', latest(carsFor('empresas'))),
    ...entries('/cars', 0.8, 'daily', latest(publishedCars())),
    ...entries('/el-club', 0.6, 'monthly'),
    ...entries('/privacy-policy', 0.2, 'yearly'),
    ...entries('/terms-and-conditions', 0.2, 'yearly'),
    ...publishedCars().flatMap((car) => OFFERS.filter((offer) => car.offers[offer]).flatMap((offer) => entries(`/${offer}/cars/${car.id}`, 0.7, 'weekly', (l) => changed(car, l)))),
  ];
}
