import type { Car } from '@/lib/cars/types';

const text = (language: string) => ({ summary: `Summary ${language}`, description: `##Engine##\nText ${language}` });

/** A complete car that does not exist. */
export const exampleCar = (): Car => ({
  id: 900,
  status: 'published',
  name: 'Test Car',
  brand: 'Test',
  model: 'Test Car 1.0',
  category: 'suv',
  location: 'Valencia',
  featured: false,
  facts: { year: 2024, mileageKm: 12000, fuel: 'petrol', gearbox: 'manual' },
  offers: { suscripcion: true, compra: true, empresas: true },
  prices: { subscriptionBase: 500, subscriptionDiscount: 0, dailyInclVat: 60, purchase: 15000, financing: [{ months: 96, monthly: 200, total: 19200 }], minMonths: 1 },
  texts: { es: text('es'), en: text('en'), uk: text('uk'), ru: text('ru') },
  pictures: {
    covers: { suscripcion: { file: 'a.png', width: 100, height: 100 }, compra: { file: 'a.png', width: 100, height: 100 }, empresas: { file: 'a.png', width: 100, height: 100 } },
    gallery: [{ file: 'b.png', width: 100, height: 80 }],
  },
  updated: '2026-12-27',
});
