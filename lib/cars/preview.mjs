// Drafts live outside git, because the repository is public. A folder per car: car.json and its new pictures.
import { createHmac, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/** Cookie of the browser that opened a preview link: "<number>.<key>". It shows the draft of this one car. */
export const PREVIEW_COOKIE = 'car_preview';

export const draftsFolder = () => process.env.CAR_DRAFTS_DIR || path.join(process.cwd(), 'drafts/cars');

/** Key for the preview of one car. Without CAR_PREVIEW_SECRET there is no preview. */
export function previewToken(/** @type {number | string} */ id) {
  const secret = process.env.CAR_PREVIEW_SECRET;
  return secret ? createHmac('sha256', secret).update(`car ${id}`).digest('hex').slice(0, 32) : undefined;
}

export function isPreviewToken(/** @type {string} */ token, /** @type {number | string} */ id) {
  const expected = previewToken(id);
  return !!expected && token.length === expected.length && timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}

/**
 * The draft of a car, or undefined.
 * @param {string} id
 * @returns {import('./load.mjs').Car | undefined}
 */
export function readDraft(id) {
  const file = path.join(draftsFolder(), id, 'car.json');
  return /^[1-9]\d*$/.test(id) && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : undefined;
}
