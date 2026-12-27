import { describe, expect, it } from 'vitest';
import { route, similarCars, type RouteCar } from '@/lib/routing';

const on = { suscripcion: true, compra: true, empresas: true };
const cars: RouteCar[] = [
  { id: 18, name: 'BMW X1', category: 'suv', status: 'published', offers: on },
  { id: 20, name: 'Benelli', category: 'coupe', status: 'published', offers: { ...on, empresas: false } },
  { id: 30, name: 'Gone', category: 'suv', status: 'removed', offers: { ...on, empresas: false } },
  { id: 31, name: 'Replaced', category: 'suv', status: 'removed', offers: on, replacement: 18 },
  { id: 32, name: 'Replaced twice', category: 'suv', status: 'removed', offers: on, replacement: 31 },
  { id: 33, name: 'Replaced by a car that is gone', category: 'suv', status: 'removed', offers: on, replacement: 30 },
  { id: 34, name: 'Loop A', category: 'suv', status: 'removed', offers: on, replacement: 35 },
  { id: 35, name: 'Loop B', category: 'suv', status: 'removed', offers: on, replacement: 34 },
  { id: 36, name: 'Replaced by a car without this offer', category: 'coupe', status: 'removed', offers: on, replacement: 20 },
];
const to = (path: string, preview = false) => route(path, cars, preview);

describe('pages', () => {
  it.each(['/en', '/uk', '/ru', '/es/compra', '/en/suscripcion', '/ru/el-club', '/uk/cars', '/es/privacy-policy', '/es/terms-and-conditions', '/es/success', '/es/suscripcion/cars/18'])('%s is served as it is', (path) => {
    expect(to(path)).toEqual({ kind: 'pass' });
  });
  it.each(['es', 'en', 'uk', 'ru'])('the two-part pages are served in %s', (locale) => {
    expect(to(`/${locale}/suscripcion/requisitos`)).toEqual({ kind: 'pass' });
    expect(to(`/${locale}/alquiler-coche-por-meses/valencia`)).toEqual({ kind: 'pass' });
  });
  it('/ is the Spanish home page', () => {
    expect(to('/')).toEqual({ kind: 'rewrite', to: '/es' });
  });
});

describe('address variants reach their page with one permanent redirect', () => {
  it.each([
    ['/es', '/'], ['/es/', '/'], ['/en/', '/en'],
    ['/compra', '/es/compra'], ['/compra/', '/es/compra'], ['/es//compra', '/es/compra'],
    ['/suscripcion/cars/18', '/es/suscripcion/cars/18'],
    ['/suscripcion/requisitos', '/es/suscripcion/requisitos'], ['/suscripcion/requisitos/', '/es/suscripcion/requisitos'], ['/ru/suscripcion/requisitos/', '/ru/suscripcion/requisitos'],
    ['/alquiler-coche-por-meses/valencia', '/es/alquiler-coche-por-meses/valencia'], ['/uk/alquiler-coche-por-meses/valencia/', '/uk/alquiler-coche-por-meses/valencia'],
    ['/cars/18', '/es/suscripcion/cars/18'], ['/en/cars/18', '/en/suscripcion/cars/18'], ['/cars/18/', '/es/suscripcion/cars/18'],
  ])('%s to %s', (from, target) => {
    expect(to(from)).toEqual({ kind: 'redirect', to: target, status: 308 });
    expect(['pass', 'rewrite']).toContain(to(target).kind);
  });
});

describe('missing', () => {
  it.each([
    ['/es/compra/cars/999', '/es/missing/car'], ['/en/suscripcion/cars/018', '/en/missing/car'], ['/uk/empresas/cars/18.5', '/uk/missing/car'], ['/ru/cars/999', '/ru/missing/car'], ['/compra/cars/999', '/es/missing/car'],
    ['/en/empresas/cars/20', '/en/missing/offer'],
    ['/en/nothing', '/en/missing/page'], ['/nothing', '/es/missing/page'], ['/es/en', '/es/missing/page'], ['/es/missing/car', '/es/missing/page'], ['/es/gone/compra/30', '/es/missing/page'], ['/es/compra/cars', '/es/missing/page'], ['/es/compra/cars/18/more', '/es/missing/page'], ['/es/__proto__', '/es/missing/page'],
    ['/es/alquiler-coche-por-meses', '/es/missing/page'], ['/es/suscripcion/other', '/es/missing/page'], ['/es/suscripcion/requisitos/x', '/es/missing/page'], ['/es/alquiler-coche-por-meses/valencia/x', '/es/missing/page'], ['/es/compra/requisitos', '/es/missing/page'],
  ])('%s shows %s', (path, page) => {
    expect(to(path)).toEqual({ kind: 'missing', to: page });
  });
});

describe('removed cars', () => {
  it('a removed car is gone, in its language', () => {
    expect(to('/uk/compra/cars/30')).toEqual({ kind: 'gone', to: '/uk/gone/compra/30' });
    expect(to('/en/cars/30')).toEqual({ kind: 'gone', to: '/en/gone/suscripcion/30' });
  });
  it('an offer the removed car never had is missing', () => {
    expect(to('/uk/empresas/cars/30')).toEqual({ kind: 'missing', to: '/uk/missing/offer' });
  });
  it('a replaced car leads to its replacement in one step', () => {
    expect(to('/en/compra/cars/31')).toEqual({ kind: 'redirect', to: '/en/compra/cars/18', status: 301 });
    expect(to('/en/compra/cars/32')).toEqual({ kind: 'redirect', to: '/en/compra/cars/18', status: 301 });
  });
  it.each([33, 34])('car %i has no living replacement and is gone', (id) => {
    expect(to(`/es/compra/cars/${id}`)).toEqual({ kind: 'gone', to: `/es/gone/compra/${id}` });
  });
  it('a replacement without this offer does not count', () => {
    expect(to('/es/empresas/cars/36')).toEqual({ kind: 'gone', to: '/es/gone/empresas/36' });
  });
});

describe('preview', () => {
  it('lets unknown cars through to the page, which checks the secret', () => {
    expect(to('/en/compra/cars/999', true)).toEqual({ kind: 'pass' });
    expect(to('/en/compra/cars/abc', true)).toEqual({ kind: 'missing', to: '/en/missing/car' });
  });
});

it('similar cars are on offer, same category first', () => {
  expect(similarCars(cars, 30, 'compra').map((c) => c.id)).toEqual([18, 20]);
  expect(similarCars(cars, 30, 'empresas').map((c) => c.id)).toEqual([18]);
});
