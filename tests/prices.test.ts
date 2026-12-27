import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dailyPrice, MILEAGE_OPTIONS, monthlyPrice, monthlyPriceParts, rentalTotal, DURATION_RANGES } from '@/lib/cars/prices';

const base = { subscriptionBase: 829, subscriptionDiscount: 0 };

describe('monthly price', () => {
  it('has 16 combinations', () => {
    expect(DURATION_RANGES.length * MILEAGE_OPTIONS.length).toBe(16);
  });
  it.each([
    ['12+', 800, 829], ['12+', 1250, 839], ['12+', 1500, 879], ['12+', 2500, 1036],
    ['1-3', 800, 995], ['1-3', 2500, 1244], ['3-6', 1500, 967], ['6-12', 1250, 880],
  ])('%s months with %i km', (range, km, price) => {
    expect(monthlyPrice(base, range, km)).toBe(price);
  });
  it('takes the discount off at the end', () => {
    expect(monthlyPriceParts({ subscriptionBase: 829, subscriptionDiscount: 70 }, '1-3', 2500)).toEqual({ afterRange: 995, mileage: 249, discount: 70, total: 1174 });
  });
});

describe('daily price', () => {
  it('is shown without VAT in whole euros', () => {
    expect(dailyPrice(90)).toBe(74);
    expect(dailyPrice(120)).toBe(99);
  });
  it('rounds the total once, at the end', () => {
    expect(rentalTotal(90, 31)).toEqual({ inclVat: 2790, shown: 2306 });
  });
});

describe('the catalogue', () => {
  const rows = fs.readFileSync('tests/fixtures/shown-prices.csv', 'utf8').trim().split('\n').slice(1).map((r) => r.split(','));
  it.each(rows)('car %s (%s) keeps its %s price', (id, _name, offer, _ld, shown) => {
    const { prices, offers } = JSON.parse(fs.readFileSync(`content/cars/${id}.json`, 'utf8'));
    expect(offers[offer]).toBe(true);
    const now = offer === 'compra' ? prices.purchase : offer === 'empresas' ? dailyPrice(prices.dailyInclVat) : monthlyPrice(prices, '12+', 800);
    expect(now).toBe(Number(shown));
  });
  it('offers nothing that has no baseline price', () => {
    const now = fs.readdirSync('content/cars').flatMap((f) => { const c = JSON.parse(fs.readFileSync(`content/cars/${f}`, 'utf8')); return Object.entries(c.offers).filter(([, on]) => on).map(([o]) => `${c.id}/${o}`); });
    expect(now.sort()).toEqual(rows.map((r) => `${r[0]}/${r[2]}`).sort());
  });
});
