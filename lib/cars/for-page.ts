import { draftMode } from 'next/headers';
import { findCar } from './catalogue';
import { readDraft } from './preview.mjs';
import type { Car, Offer } from './types';

/** The car of a page: published and on offer. In the preview a draft comes first. */
export async function carForPage(id: string, offer: Offer): Promise<Car | undefined> {
  const { isEnabled } = await draftMode();
  const car = (isEnabled ? readDraft(id) : undefined) ?? findCar(id);
  return car?.offers[offer] ? car : undefined;
}
