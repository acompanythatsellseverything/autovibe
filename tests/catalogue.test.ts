import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cardsFor, carsFor, findCar, listMaximum, pageData, publishedCars } from '@/lib/cars/catalogue';

const LANGUAGES = ['es', 'en', 'uk', 'ru'] as const;

describe('catalogue', () => {
  it('holds the 21 cars in the order of the old site', () => {
    expect(publishedCars().map((c) => c.id)).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 2, 20, 21, 22, 3, 4, 5, 6, 7, 8, 9]);
  });
  it('leaves a car out of an offer that is switched off', () => {
    expect(carsFor('suscripcion')).toHaveLength(21);
    expect(carsFor('compra').some((c) => c.id === 22)).toBe(false);
    expect(carsFor('empresas').some((c) => c.id === 20)).toBe(false);
  });
  it('finds a car only by its exact number', () => {
    expect(findCar('18')?.name).toBe('BMW X1');
    for (const wrong of ['018', '18.5', '999999', 'x', '']) expect(findCar(wrong)).toBeUndefined();
  });
  it('sets the price filter to the dearest car, so no car is hidden at first', () => {
    expect(listMaximum('suscripcion')).toBe(1200);
    expect(listMaximum('compra')).toBe(39900);
    expect(listMaximum('empresas')).toBe(1000);
  });
  it('gives a card only what a card shows', () => {
    const card = cardsFor('compra', 'en').find((c) => c.id === 18);
    expect(card).toEqual({ id: 18, name: 'BMW X1', summary: 'Premium 4x4 diesel', price: 39900, cover: '/media/cars/18/Group_159_eae6ea3c42.png' });
  });
  it('gives the page its text in the language of the page', () => {
    const page = pageData(findCar('13')!, 'ru');
    expect(page.heading).toBe('Toyota Auris HEV 1.8, бензин, 2018');
    expect(page.description).toMatch(/^##Двигатель и динамика##/);
    expect(pageData(findCar('13')!, 'es').heading).toBe('Toyota Auris HEV 1.8 Gasolina 2018');
  });
  it('has no Spanish in the other languages', () => {
    const spanish = /[ñ¿¡]|ción\b|\b(motor diésel|gasolina|cambio manual|maletero|plazas|puertas|litros|frenos|asientos|diseño|coche|con|para|según)\b/i;
    for (const car of publishedCars()) for (const language of LANGUAGES.slice(1)) {
      const { heading, summary, description } = pageData(car, language);
      expect(`${heading} ${summary} ${description}`, `car ${car.id} ${language}`).not.toMatch(spanish);
      if (language !== 'en') expect(description, `car ${car.id} ${language}`).toMatch(/[а-яіїє]{5}/i);
    }
  });
  it('keeps every number of the Spanish text in the translations', () => {
    const numbers = (text: string) => (text.replace(/(\d)[.,](?=\d{3}(?!\d))/g, '$1').replaceAll(',', '.').match(/\d+(\.\d+)?/g) ?? []).sort();
    for (const car of publishedCars()) for (const language of LANGUAGES.slice(1)) expect(numbers(car.texts[language].description), `car ${car.id} ${language}`).toEqual(numbers(car.texts.es.description));
  });
  it('has every picture as a file', () => {
    for (const car of publishedCars()) for (const { file } of [...Object.values(car.pictures.covers), ...car.pictures.gallery]) expect(fs.existsSync(`public/media/cars/${car.id}/${file}`), `${car.id}/${file}`).toBe(true);
  });
});
