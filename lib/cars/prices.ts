import type { Prices } from './types';

/** Prices per day are stored with VAT and shown without it. */
export const VAT_RATE = 1.21;

/** Duration in months and its surcharge on the base price. */
export const DURATION_RANGES = [
  { range: '1-3', multiplier: 1.2 },
  { range: '3-6', multiplier: 1.1 },
  { range: '6-12', multiplier: 1.05 },
  { range: '12+', multiplier: 1 },
] as const;

/** Kilometres per month and their surcharge: a fixed amount or a percentage of the price for the duration. */
export const MILEAGE_OPTIONS = [
  { km: 800, addEuro: 0, addPercent: 0 },
  { km: 1250, addEuro: 10, addPercent: 0 },
  { km: 1500, addEuro: 0, addPercent: 6 },
  { km: 2500, addEuro: 0, addPercent: 25 },
] as const;

type SubscriptionPrices = Pick<Prices, 'subscriptionBase' | 'subscriptionDiscount'>;

/** The lines of the price summary: duration first, then mileage, then the discount. */
export function monthlyPriceParts({ subscriptionBase = 0, subscriptionDiscount }: SubscriptionPrices, range: string, km: number) {
  const afterRange = Math.round(subscriptionBase * (DURATION_RANGES.find((r) => r.range === range)?.multiplier ?? 1));
  const option = MILEAGE_OPTIONS.find((m) => m.km === km);
  const mileage = (option?.addEuro ?? 0) + Math.round(afterRange * ((option?.addPercent ?? 0) / 100));
  return { afterRange, mileage, discount: subscriptionDiscount, total: afterRange + mileage - subscriptionDiscount };
}

export const monthlyPrice = (prices: SubscriptionPrices, range: string, km: number) => monthlyPriceParts(prices, range, km).total;

/** Price per day as shown: without VAT, whole euros. */
export const dailyPrice = (dailyInclVat: number) => Math.round(dailyInclVat / VAT_RATE);

/** Total of a rental: `inclVat` goes into the enquiry, `shown` is on the page. */
export function rentalTotal(dailyInclVat: number, days: number) {
  const inclVat = dailyInclVat * days;
  return { inclVat, shown: Math.round(inclVat / VAT_RATE) };
}
