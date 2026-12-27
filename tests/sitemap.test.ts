import { describe, expect, it, vi } from 'vitest';
import type { Car } from '@/lib/cars/types';
import { exampleCar } from './fixtures/example-car';

const offers = { suscripcion: true, compra: true, empresas: true };
const cars: Car[] = [
  { ...exampleCar(), id: 1, status: 'published', offers, updated: '2026-04-01' },
  { ...exampleCar(), id: 2, status: 'removed', offers: { ...offers, compra: false }, updated: '2026-05-01', removal: { date: '2026-06-01' } },
];
vi.mock('@/lib/cars/catalogue', () => ({ allCars: () => cars, publishedCars: () => cars.filter((car) => car.status === 'published') }));
const textDay = { value: '2026-05-15' };
vi.mock('@/lib/pages/texts', () => ({ pageTexts: () => ({ updated: textDay.value }) }));

describe('sitemap', () => {
  it('dates a list by the last car that was changed or taken off it', async () => {
    const { default: sitemap } = await import('@/app/sitemap');
    const date = (path: string) => sitemap().find(({ url }) => url === `https://autovibe.es${path}`)?.lastModified;
    expect(date('/es/suscripcion')).toBe('2026-06-01');
    expect(date('/es/cars')).toBe('2026-06-01');
    expect(date('/es/compra')).toBe('2026-04-01');
    expect(date('/es/compra/cars/1')).toBe('2026-04-01');
    expect(date('/es/suscripcion/cars/2')).toBeUndefined();
    expect(date('/es/el-club')).toBeUndefined();
  });
  it('has the two new pages in four languages, each with all language links', async () => {
    const { default: sitemap } = await import('@/app/sitemap');
    for (const [path, changeFrequency] of [['/suscripcion/requisitos', 'monthly'], ['/alquiler-coche-por-meses/valencia', 'daily']]) {
      const found = sitemap().filter(({ url }) => url.endsWith(path));
      expect(found.map(({ url }) => url)).toEqual(['es', 'en', 'uk', 'ru'].map((l) => `https://autovibe.es/${l}${path}`));
      for (const entry of found) {
        expect(entry).toMatchObject({ priority: 0.8, changeFrequency });
        expect(entry.alternates?.languages).toEqual(Object.fromEntries(['es', 'en', 'uk', 'ru'].map((l) => [l, `https://autovibe.es/${l}${path}`])));
      }
    }
  });
  it('dates them by the last text change, and those with cars by the later of text and cars', async () => {
    const { default: sitemap } = await import('@/app/sitemap');
    const date = (path: string) => sitemap().find(({ url }) => url === `https://autovibe.es${path}`)?.lastModified;
    expect(date('/es/suscripcion/requisitos')).toBe('2026-05-15');
    expect(date('/es/alquiler-coche-por-meses/valencia')).toBe('2026-06-01');
    textDay.value = '2026-07-01';
    expect(date('/es/alquiler-coche-por-meses/valencia')).toBe('2026-07-01');
    expect(date('/es/suscripcion')).toBe('2026-07-01');
    expect(date('/es/compra')).toBe('2026-04-01');
  });
});
