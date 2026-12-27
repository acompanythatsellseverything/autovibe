import type { Offer } from './types';

/** Height of the letters and widest line, in percent of the width of the picture, measured on the covers with a painted price. */
const LETTER_SIZE = 9.4;
const LINE_WIDTH = 78;
/** Average width of a letter of the cover font, as a part of its height. */
const LETTER_WIDTH = 0.83;
/** Room for the tax words beside a price without VAT: two short lines and the gap. */
const TAX_WIDTH = 17;

const UNITS = { suscripcion: 'carPage.mes', empresas: 'carPage.dia' } as const;

/**
 * The words on a cover and the size of the letters. `price` is the price of the card (`cardData`):
 * per month, or per day without VAT, which `tax` then says in the words of the car page. Cars for sale have no price on the cover.
 */
export function coverPrice(price: number, offer: Offer, t: (key: string) => string) {
  if (offer === 'compra') return undefined;
  const amount = `€${price}/${t(UNITS[offer])}`;
  const tax = offer === 'empresas' ? t('carPage.masIva') : undefined;
  const room = LINE_WIDTH - (tax ? TAX_WIDTH : 0);
  return { from: t('carPage.desde'), amount, tax, size: Math.min(LETTER_SIZE, Number((room / (LETTER_WIDTH * amount.length)).toFixed(2))) };
}
