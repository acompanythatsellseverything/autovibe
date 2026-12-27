import { describe, expect, it, vi } from 'vitest';
import type { Car } from '@/lib/cars/types';
import { exampleCar } from './fixtures/example-car';

const offers = { suscripcion: true, compra: true, empresas: true };
const cars: Car[] = [
  { ...exampleCar(), id: 1, status: 'published', offers, updated: '2026-04-01' },
  { ...exampleCar(), id: 2, status: 'removed', offers: { ...offers, compra: false }, updated: '2026-05-01', removal: { date: '2026-06-01' } },
];
vi.mock('@/lib/cars/catalogue', () => ({ allCars: () => cars, publishedCars: () => cars.filter((car) => car.status === 'published') }));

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
});
