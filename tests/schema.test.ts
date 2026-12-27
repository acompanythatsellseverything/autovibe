import { describe, expect, it } from 'vitest';
import { checkCar } from '@/lib/cars/schema.mjs';
import { exampleCar } from './fixtures/example-car';

const problems = (change: (car: ReturnType<typeof exampleCar>) => void) => {
  const car = exampleCar();
  change(car);
  return checkCar(car).problems.join('\n');
};

describe('checkCar', () => {
  it('accepts a complete car', () => {
    expect(checkCar(exampleCar())).toMatchObject({ ok: true, problems: [] });
  });
  it('names the car and the missing language', () => {
    expect(problems((c) => { delete (c.texts as Record<string, unknown>).uk; })).toMatch(/car 900.*texts\.uk/);
  });
  it('needs a price for every offer that is switched on', () => {
    expect(problems((c) => { delete c.prices.purchase; })).toMatch(/prices\.purchase/);
    expect(problems((c) => { delete c.prices.purchase; c.offers.compra = false; })).toBe('');
  });
  it('needs facts on a new car and allows gaps on a placeholder', () => {
    expect(problems((c) => { delete c.facts; })).toMatch(/facts/);
    expect(problems((c) => { delete c.facts; c.placeholder = true; })).toBe('');
  });
  it('refuses unknown fields, so that internal notes never reach the public files', () => {
    expect(problems((c) => { (c as Record<string, unknown>).ref = 'internal'; })).toMatch(/ref/);
  });
  it('needs a removal date on a removed car and refuses a replacement by itself', () => {
    expect(problems((c) => { c.status = 'removed'; })).toMatch(/removal/);
    expect(problems((c) => { c.status = 'removed'; c.removal = { date: '2026-12-27', replacement: 900 }; })).toMatch(/replacement/);
  });
  it('refuses a discount above the base price', () => {
    expect(problems((c) => { c.prices.subscriptionDiscount = 5000; })).toMatch(/subscriptionDiscount/);
  });
});
