import path from 'node:path';
import type { Locale } from '@/lib/i18n/locales';
import { loadCars } from './load.mjs';
import { previewToken } from './preview.mjs';
import { dailyPrice, monthlyPrice } from './prices';
import type { Car, Offer } from './types';

/** All cars of this version of the site. A faulty record stops the build with the number of the car. */
const cars: Car[] = loadCars(path.join(process.cwd(), 'content/cars'));

export const allCars = () => cars;
export const publishedCars = () => cars.filter((car) => car.status === 'published');
export const carsFor = (offer: Offer) => publishedCars().filter((car) => car.offers[offer]);

/** A published car by the number in the address, written exactly as it is. */
export const findCar = (id: string) => publishedCars().find((car) => String(car.id) === id);

/** Pictures of a draft are not public yet: their address needs the key of the preview. */
export const pictureUrl = (car: Car, file: string) => (car.status === 'draft' ? `/api/preview/${car.id}/${previewToken(car.id)}/${file}` : `/media/cars/${car.id}/${file}`);

/** The price a list shows, filters and sorts by: the number of the car page, so per day without VAT, otherwise with VAT. */
function listPrice(car: Car, offer: Offer) {
  const { subscriptionBase = 0, subscriptionDiscount, purchase = 0, dailyInclVat = 0 } = car.prices;
  return { suscripcion: subscriptionBase - subscriptionDiscount, compra: purchase, empresas: dailyPrice(dailyInclVat) }[offer];
}

/** Upper end of the price filter: the dearest car, at least 1000. */
export const listMaximum = (offer: Offer) => Math.max(1000, ...carsFor(offer).map((car) => listPrice(car, offer)));

/** What a card in a list shows, and nothing more, so that the pages stay small. */
export type CarCardData = { id: number; name: string; summary: string; price: number; cover: string };

export const cardData = (car: Car, offer: Offer, locale: Locale): CarCardData => ({
  id: car.id,
  name: car.name,
  summary: car.texts[locale].summary,
  price: listPrice(car, offer),
  cover: pictureUrl(car, car.pictures.covers[offer].file),
});

export const cardsFor = (offer: Offer, locale: Locale) => carsFor(offer).map((car) => cardData(car, offer, locale));

/** The cars with the lowest price in the list of an offer, cheapest first. */
export const cheapestCards = (offer: Offer, locale: Locale, count: number) => cardsFor(offer, locale).sort((a, b) => a.price - b.price).slice(0, count);

/** Subscription cars of a city that can be taken from one month, cheapest first, with the price for one to three months. */
export const monthlyCardsIn = (city: string, locale: Locale): CarCardData[] =>
  carsFor('suscripcion')
    .filter((car) => car.location === city && car.prices.minMonths === 1)
    .map((car) => ({ ...cardData(car, 'suscripcion', locale), price: monthlyPrice(car.prices, '1-3', 800) }))
    .sort((a, b) => a.price - b.price);

/** What a car page shows, in one language. */
export type CarPageData = {
  id: number;
  name: string;
  heading: string;
  summary: string;
  description: string;
  gallery: string[];
  prices: Car['prices'];
};

export const pageData = (car: Car, locale: Locale): CarPageData => ({
  id: car.id,
  name: car.name,
  heading: car.texts[locale].model ?? car.model,
  summary: car.texts[locale].summary,
  description: car.texts[locale].description,
  gallery: car.pictures.gallery.map(({ file }) => pictureUrl(car, file)),
  prices: car.prices,
});
