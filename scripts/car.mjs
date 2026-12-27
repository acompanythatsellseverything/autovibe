// Creates, checks, previews, publishes and removes cars: node scripts/car.mjs help
// "Publish" and "remove" only change the files of this copy. Visitors see it after a release (ops/README.md).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import sharp from 'sharp';
import { loadCars } from '../lib/cars/load.mjs';
import { previewToken } from '../lib/cars/preview.mjs';
import { checkCar, LANGUAGES, OFFERS } from '../lib/cars/schema.mjs';

/** @typedef {import('../lib/cars/load.mjs').Car} Car */

/** Pictures are shown up to about 1500 pixels wide on phones and small screens with sharp displays. */
const SMALLEST_WIDTH = 1000;

const records = (/** @type {string} */ root) => path.join(root, 'content/cars');
const recordFile = (/** @type {string} */ root, /** @type {number} */ id) => path.join(records(root), `${id}.json`);
const publicPictures = (/** @type {string} */ root, /** @type {number} */ id) => path.join(root, 'public/media/cars', String(id));
const drafts = (/** @type {string} */ root) => process.env.CAR_DRAFTS_DIR || path.join(root, 'drafts/cars');
const draftFolder = (/** @type {string} */ root, /** @type {number} */ id) => path.join(drafts(root), String(id));
const draftFile = (/** @type {string} */ root, /** @type {number} */ id) => path.join(draftFolder(root, id), 'car.json');
/** The published record as it was when the draft was started. */
const baseFile = (/** @type {string} */ root, /** @type {number} */ id) => path.join(draftFolder(root, id), 'base.json');

const read = (/** @type {string} */ file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const write = (/** @type {string} */ file, /** @type {object} */ record) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(record, null, 2)}\n`);
};

function readDraft(/** @type {string} */ root, /** @type {number} */ id) {
  if (!fs.existsSync(draftFile(root, id))) throw new Error(`Car ${id} has no draft. Use "new" or "edit" first.`);
  return read(draftFile(root, id));
}

function readPublished(/** @type {string} */ root, /** @type {number} */ id) {
  const car = fs.existsSync(recordFile(root, id)) ? read(recordFile(root, id)) : undefined;
  if (car?.status !== 'published') throw new Error(`Car ${id} is not published.`);
  return /** @type {Car} */ (car);
}

/** Starts the draft of a new car under the next free number. */
export function newCar(/** @type {string} */ root) {
  const folders = fs.existsSync(drafts(root)) ? fs.readdirSync(drafts(root)) : [];
  const used = [...fs.readdirSync(records(root)).map((file) => parseInt(file, 10)), ...folders.map(Number)].filter(Number.isInteger);
  const id = Math.max(0, ...used) + 1;
  const text = { summary: '', description: '' };
  write(draftFile(root, id), {
    id,
    status: 'draft',
    name: '',
    brand: '',
    model: '',
    category: '',
    location: 'Valencia',
    featured: false,
    facts: { year: null, mileageKm: null, fuel: '', gearbox: '' },
    offers: { suscripcion: false, compra: false, empresas: false },
    prices: { subscriptionDiscount: 0, financing: [], minMonths: 1 },
    texts: Object.fromEntries(LANGUAGES.map((language) => [language, text])),
    pictures: { covers: Object.fromEntries(OFFERS.map((offer) => [offer, { file: '' }])), gallery: [] },
    updated: '',
  });
  return id;
}

/** Starts a draft from a published car. The published car stays as it is. */
export function editCar(/** @type {string} */ root, /** @type {number} */ id) {
  const car = readPublished(root, id);
  if (fs.existsSync(draftFile(root, id))) throw new Error(`Car ${id} already has a draft.`);
  write(draftFile(root, id), { ...car, status: 'draft' });
  write(baseFile(root, id), car);
}

/** Measures the pictures of a draft, writes their sizes into it and returns everything that is wrong. */
export async function checkDraft(/** @type {string} */ root, /** @type {number} */ id) {
  const draft = readDraft(root, id);
  /** @type {Set<string>} */
  const problems = new Set();
  if (draft.id !== id) problems.add(`car ${id}: id: must be ${id}`);

  for (const picture of [...Object.values(draft.pictures?.covers ?? {}), ...(draft.pictures?.gallery ?? [])]) {
    if (!picture.file || path.basename(picture.file) !== picture.file) continue; // reported by the record check
    const own = path.join(draftFolder(root, id), picture.file);
    const published = path.join(publicPictures(root, id), picture.file);
    const file = [own, published].find((f) => fs.existsSync(f));
    if (!file) {
      problems.add(`${picture.file}: the picture is not in ${draftFolder(root, id)}`);
      continue;
    }
    if (file === own && fs.existsSync(published) && !fs.readFileSync(own).equals(fs.readFileSync(published))) {
      problems.add(`${picture.file}: the name is in use for another picture of this car, give the new one a new name`);
    }
    try {
      const { width, height } = await sharp(file).metadata();
      Object.assign(picture, { width, height });
      if (file === own && width < SMALLEST_WIDTH) problems.add(`${picture.file}: ${width} pixels wide, at least ${SMALLEST_WIDTH} are needed`);
    } catch {
      problems.add(`${picture.file}: cannot be read as a picture`);
    }
  }
  write(draftFile(root, id), draft);
  // The date is set when the car is published
  for (const text of checkCar({ ...draft, status: 'draft', updated: draft.updated || '2000-01-01' }).problems) problems.add(text);
  return [...problems];
}

/** Links that open the draft in every language and offer. They need the site that holds this draft. */
export function previewLinks(/** @type {string} */ root, /** @type {number} */ id, /** @type {string} */ site) {
  const draft = readDraft(root, id);
  const token = previewToken(id);
  if (!token) throw new Error('CAR_PREVIEW_SECRET is not set, so there is no preview.');
  return LANGUAGES.flatMap((language) => OFFERS.filter((offer) => draft.offers[offer]).map((offer) => `${site}/api/preview/${id}/${token}?language=${language}&offer=${offer}`));
}

/** Moves a checked draft into the records of the site. */
export async function publishCar(/** @type {string} */ root, /** @type {number} */ id, /** @type {string} */ today) {
  const problems = await checkDraft(root, id);
  if (problems.length) throw new Error(`Car ${id} is not ready:\n${problems.join('\n')}`);
  const car = { ...readDraft(root, id), status: 'published' };
  const before = fs.existsSync(recordFile(root, id)) ? readPublished(root, id) : undefined;
  if (before && !(fs.existsSync(baseFile(root, id)) && isDeepStrictEqual(read(baseFile(root, id)), before))) {
    throw new Error(`Car ${id} changed after this draft was started. Publishing would undo that change. Delete ${draftFolder(root, id)}, use "edit" again and repeat your change.`);
  }

  const withoutTexts = (/** @type {Car} */ record) => ({ ...record, texts: null });
  if (before && isDeepStrictEqual(withoutTexts(before), withoutTexts(car))) {
    const changed = LANGUAGES.filter((language) => !isDeepStrictEqual(before.texts[language], car.texts[language]));
    if (!changed.length) throw new Error(`Car ${id}: no change, nothing to publish.`);
    for (const language of changed) car.texts[language].updated = today;
  } else {
    car.updated = today;
    for (const language of LANGUAGES) delete car.texts[language].updated;
  }

  fs.mkdirSync(publicPictures(root, id), { recursive: true });
  for (const { file } of [...Object.values(car.pictures.covers), ...car.pictures.gallery]) {
    const own = path.join(draftFolder(root, id), file);
    if (fs.existsSync(own)) fs.copyFileSync(own, path.join(publicPictures(root, id), file));
  }
  write(recordFile(root, id), car);
  loadCars(records(root)); // the same check as the build
  fs.rmSync(draftFolder(root, id), { recursive: true });
}

/** Takes a car off the site. Its record and number stay. A car of the same model can take over its address. */
export function removeCar(/** @type {string} */ root, /** @type {number} */ id, /** @type {string} */ today, /** @type {number | undefined} */ replacement = undefined) {
  const car = readPublished(root, id);
  if (replacement !== undefined) {
    if (replacement === id || readPublished(root, replacement).name !== car.name) throw new Error(`Car ${replacement} is not another car of the same model.`);
  }
  write(recordFile(root, id), { ...car, status: 'removed', removal: { date: today, ...(replacement !== undefined && { replacement }) } });
}

const HELP = `Cars of the site. A draft is a folder drafts/cars/<number>/ with car.json and its new pictures.

  node scripts/car.mjs new                          start a new car
  node scripts/car.mjs edit <number>                start a change of a published car
  node scripts/car.mjs check <number>               measure the pictures and name everything that is missing
  node scripts/car.mjs preview <number> [address]   links to see the draft before it is published
  node scripts/car.mjs publish <number>             take the draft into the site files
  node scripts/car.mjs remove <number> [number]     take a car off; second number: car of the same model that replaces it

Visitors see a change only after the next release, see ops/README.md.`;

async function main(/** @type {string[]} */ [command, first, second]) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(new Date());
  if (command === 'new') {
    const id = newCar(root);
    return `Car ${id}: fill ${draftFile(root, id)} and put the pictures beside it.`;
  }
  if (!['edit', 'check', 'preview', 'publish', 'remove'].includes(command)) return HELP;
  const id = Number(first);
  if (!Number.isInteger(id) || id < 1) throw new Error('The number of the car is missing.');
  switch (command) {
    case 'edit':
      editCar(root, id);
      return `Car ${id}: change ${draftFile(root, id)}.`;
    case 'check': {
      const problems = await checkDraft(root, id);
      if (problems.length) throw new Error(problems.join('\n'));
      return `Car ${id} is complete.`;
    }
    case 'preview':
      return previewLinks(root, id, second ?? 'http://localhost:3000').join('\n');
    case 'publish':
      await publishCar(root, id, today);
      return `Car ${id} is in the site files. Next: commit and release.`;
    default:
      removeCar(root, id, today, second === undefined ? undefined : Number(second));
      return `Car ${id} is removed from the site files. Next: commit and release.`;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then(console.log, (error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
