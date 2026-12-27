import { cookies, draftMode } from 'next/headers';
import { findCar } from './catalogue';
import { isPreviewToken, PREVIEW_COOKIE, readDraft } from './preview.mjs';
import type { Car, Offer } from './types';

/** The draft this browser may see. The cookies are read only in the preview, so that the pages stay finished pages. */
async function previewedDraft(id: string) {
  if (!(await draftMode()).isEnabled) return undefined;
  const [car, token = ''] = (await cookies()).get(PREVIEW_COOKIE)?.value.split('.') ?? [];
  return car === id && isPreviewToken(token, id) ? readDraft(id) : undefined;
}

/** The car of a page: published and on offer. In the preview its draft comes first. */
export async function carForPage(id: string, offer: Offer): Promise<Car | undefined> {
  const car = (await previewedDraft(id)) ?? findCar(id);
  return car?.offers[offer] ? car : undefined;
}
