// The record of one car. Used by the site, by the scripts in scripts/ and by the tests.
import { z } from 'zod';

export const LANGUAGES = /** @type {const} */ (['es', 'en', 'uk', 'ru']);
export const OFFERS = /** @type {const} */ (['suscripcion', 'compra', 'empresas']);

const text = z.string().trim().min(1);
const euros = z.number().positive();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'must be a date like 2026-12-27');

const picture = z.strictObject({
  file: z.string().regex(/^[\w.-]+\.(png|jpe?g|webp)$/i, 'must be a plain picture file name'),
  width: z.int().positive(),
  height: z.int().positive(),
});

const languageTexts = z.strictObject({
  /** One line for the lists. */
  summary: text,
  /** Text of the car page. Headings: ##Heading##, bold: **word**, lists: lines that begin with "- ". */
  description: text,
  /** Model name in this language, only where the general one contains Spanish words. */
  model: text.optional(),
  /** Day of the last change of this language, where it is later than the change of the car itself. */
  updated: day.optional(),
});

export const carSchema = z
  .strictObject({
    /** Part of the address. Never changed and never used again for another car. */
    id: z.int().positive(),
    status: z.enum(['draft', 'published', 'removed']),
    /** True for the cars taken over in December 2026: missing facts are allowed. */
    placeholder: z.boolean().optional(),
    name: text,
    brand: text,
    model: text,
    category: z.enum(['suv', 'sedan', 'hatchback', 'convertible', 'coupe', 'city hatchback', 'furgon', 'moto']),
    location: text,
    featured: z.boolean(),
    facts: z
      .strictObject({
        year: z.int().min(1950).max(2100),
        mileageKm: z.int().nonnegative(),
        fuel: z.enum(['petrol', 'diesel', 'hybrid', 'plug-in hybrid', 'electric', 'lpg']),
        gearbox: z.enum(['manual', 'automatic']),
      })
      .optional(),
    offers: z.strictObject({ suscripcion: z.boolean(), compra: z.boolean(), empresas: z.boolean() }),
    prices: z.strictObject({
      /** Euros per month with VAT for 12 months or more and 800 km. */
      subscriptionBase: euros.optional(),
      /** Euros per month taken off the calculated price. */
      subscriptionDiscount: z.number().nonnegative(),
      /** Euros per day with VAT. The site shows it without VAT. */
      dailyInclVat: euros.optional(),
      /** Euros with VAT. */
      purchase: euros.optional(),
      financing: z.array(z.strictObject({ months: z.int().positive(), monthly: euros, total: euros })),
      minMonths: z.int().positive(),
    }),
    texts: z.strictObject({ es: languageTexts, en: languageTexts, uk: languageTexts, ru: languageTexts }),
    pictures: z.strictObject({
      /** Without a price in the picture: the site writes it on top (components/CoverPrice.tsx). */
      covers: z.strictObject({ suscripcion: picture, compra: picture, empresas: picture }),
      gallery: z.array(picture).min(1),
    }),
    /** Day of the last real change that visitors can see. */
    updated: day,
    removal: z.strictObject({ date: day, replacement: z.int().positive().optional() }).optional(),
  })
  .superRefine((car, ctx) => {
    const problem = (/** @type {string} */ path, /** @type {string} */ message) => ctx.addIssue({ code: 'custom', path: path.split('.'), message });
    if (!car.placeholder && !car.facts) problem('facts', 'year, mileageKm, fuel and gearbox are needed for a new car');
    if (car.offers.suscripcion && !car.prices.subscriptionBase) problem('prices.subscriptionBase', 'is needed because the subscription is switched on');
    if (car.offers.compra && !car.prices.purchase) problem('prices.purchase', 'is needed because the purchase is switched on');
    if (car.offers.empresas && !car.prices.dailyInclVat) problem('prices.dailyInclVat', 'is needed because the daily rental is switched on');
    if (car.prices.subscriptionBase && car.prices.subscriptionDiscount >= car.prices.subscriptionBase) problem('prices.subscriptionDiscount', 'must be lower than the base price');
    if (car.status === 'removed' && !car.removal) problem('removal', 'a removed car needs its removal date');
    if (car.status !== 'removed' && car.removal) problem('removal', 'only a removed car has a removal date');
    if (car.removal?.replacement === car.id) problem('removal.replacement', 'a car cannot replace itself');
  });

/**
 * Checks one record.
 * @param {any} record
 * @returns {{ ok: boolean, problems: string[] }}
 */
export function checkCar(record) {
  const result = carSchema.safeParse(record);
  if (result.success) return { ok: true, problems: [] };
  return {
    ok: false,
    problems: result.error.issues.map((i) => {
      const where = [...i.path, ...(i.code === 'unrecognized_keys' ? i.keys : [])].join('.');
      return `car ${record?.id ?? '?'}: ${where}: ${i.message}`;
    }),
  };
}
