import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkDraft, editCar, newCar, previewLinks, publishCar, removeCar } from '@/scripts/car.mjs';
import { loadCars } from '@/lib/cars/load.mjs';
import { exampleCar } from './fixtures/example-car';

let root: string;
const file = (...parts: string[]) => path.join(root, ...parts);
const read = (...parts: string[]) => JSON.parse(fs.readFileSync(file(...parts), 'utf8'));
const write = (record: object, ...parts: string[]) => {
  fs.mkdirSync(path.dirname(file(...parts)), { recursive: true });
  fs.writeFileSync(file(...parts), JSON.stringify(record));
};
const picture = async (width: number, ...parts: string[]) => pictureOf(width, width, ...parts);
const pictureOf = async (width: number, height: number, ...parts: string[]) => {
  fs.mkdirSync(path.dirname(file(...parts)), { recursive: true });
  await sharp({ create: { width, height, channels: 3, background: '#888' } }).png().toFile(file(...parts));
};

/** Fills the empty draft of a new car the way an agent does. */
async function fillDraft(id: number) {
  const car = exampleCar();
  const pictures = { covers: { suscripcion: { file: 'cover.png' }, compra: { file: 'cover.png' }, empresas: { file: 'cover.png' } }, gallery: [{ file: 'side.png' }] };
  write({ ...car, id, status: 'draft', pictures }, 'drafts/cars', String(id), 'car.json');
  await picture(1600, 'drafts/cars', String(id), 'cover.png');
  await picture(1200, 'drafts/cars', String(id), 'side.png');
}

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'car-script-'));
  write({ ...exampleCar(), id: 7, status: 'published' }, 'content/cars/7.json');
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

describe('new', () => {
  it('takes the next free number, also after drafts and removed cars', () => {
    write({ ...exampleCar(), id: 9, status: 'removed', removal: { date: '2026-01-01' } }, 'content/cars/9.json');
    expect(newCar(root)).toBe(10);
    expect(newCar(root)).toBe(11);
    expect(read('drafts/cars/10/car.json')).toMatchObject({ id: 10, status: 'draft' });
  });
  it('an empty draft names what is missing and cannot be published', async () => {
    const id = newCar(root);
    const problems = await checkDraft(root, id);
    for (const field of ['name', 'texts.uk.description', 'facts']) expect(problems.join('\n')).toContain(field);
    await expect(publishCar(root, id, '2026-12-27')).rejects.toThrow('name');
    expect(fs.existsSync(file('content/cars', `${id}.json`))).toBe(false);
  });
});

describe('check', () => {
  it('measures the pictures', async () => {
    const id = newCar(root);
    await fillDraft(id);
    expect(await checkDraft(root, id)).toEqual([]);
    expect(read('drafts/cars', String(id), 'car.json').pictures.covers.compra).toEqual({ file: 'cover.png', width: 1600, height: 1600 });
  });
  it('names a picture that is missing or too small', async () => {
    const id = newCar(root);
    await fillDraft(id);
    fs.rmSync(file('drafts/cars', String(id), 'cover.png'));
    await picture(300, 'drafts/cars', String(id), 'side.png');
    const problems = (await checkDraft(root, id)).join('\n');
    expect(problems).toContain('cover.png');
    expect(problems).toContain('side.png: 300 pixels wide');
  });
});

describe('publish', () => {
  it('moves record and pictures to the site and clears the draft', async () => {
    const id = newCar(root);
    await fillDraft(id);
    await publishCar(root, id, '2026-12-27');
    expect(loadCars(file('content/cars')).find((c) => c.id === id)).toMatchObject({ status: 'published', updated: '2026-12-27' });
    expect(fs.existsSync(file('public/media/cars', String(id), 'cover.png'))).toBe(true);
    expect(fs.existsSync(file('drafts/cars', String(id)))).toBe(false);
  });
});

describe('edit', () => {
  beforeEach(async () => {
    const { pictures } = exampleCar();
    for (const { file: name, width, height } of [...Object.values(pictures.covers), ...pictures.gallery]) await pictureOf(width, height, 'public/media/cars/7', name);
  });
  it('leaves the published car alone until the change is published', async () => {
    const before = read('content/cars/7.json').prices;
    editCar(root, 7);
    const draft = read('drafts/cars/7/car.json');
    write({ ...draft, prices: { ...draft.prices, purchase: 11111 } }, 'drafts/cars/7/car.json');
    expect(read('content/cars/7.json').prices).toEqual(before);
    await publishCar(root, 7, '2027-01-05');
    expect(read('content/cars/7.json')).toMatchObject({ prices: { purchase: 11111 }, updated: '2027-01-05', status: 'published' });
  });
  it('dates only the language whose text changed', async () => {
    editCar(root, 7);
    const draft = read('drafts/cars/7/car.json');
    draft.texts.uk.summary = 'Another summary';
    write(draft, 'drafts/cars/7/car.json');
    const { updated } = read('content/cars/7.json');
    await publishCar(root, 7, '2027-01-05');
    const car = read('content/cars/7.json');
    expect([car.updated, car.texts.uk.updated, car.texts.en.updated]).toEqual([updated, '2027-01-05', undefined]);
  });
  it('refuses a new picture under a name in use, because browsers keep the old one', async () => {
    editCar(root, 7);
    const { file: name, width } = exampleCar().pictures.gallery[0];
    await picture(width + 700, 'drafts/cars/7', name);
    expect((await checkDraft(root, 7)).join('\n')).toContain(`${name}: the name is in use`);
  });
  it('refuses to publish without a change, so that no date changes for nothing', async () => {
    editCar(root, 7);
    await expect(publishCar(root, 7, '2027-01-05')).rejects.toThrow('no change');
  });
  it('refuses a draft that is older than the published car', async () => {
    editCar(root, 7);
    write({ ...read('content/cars/7.json'), updated: '2027-01-04' }, 'content/cars/7.json');
    await expect(publishCar(root, 7, '2027-01-05')).rejects.toThrow('changed after this draft');
    expect(read('content/cars/7.json').updated).toBe('2027-01-04');
  });
  it('does not overwrite a draft that exists', () => {
    editCar(root, 7);
    expect(() => editCar(root, 7)).toThrow('draft');
  });
});

describe('preview', () => {
  afterEach(() => vi.unstubAllEnvs());
  it('gives one link per language and offer, without the secret itself', async () => {
    vi.stubEnv('CAR_PREVIEW_SECRET', 'a-secret-for-the-test');
    const id = newCar(root);
    await fillDraft(id);
    const links = previewLinks(root, id, 'https://example.org');
    expect(links).toHaveLength(12);
    expect(links[0]).toMatch(new RegExp(`^https://example.org/api/preview/${id}/[0-9a-f]{32}\\?language=es&offer=suscripcion$`));
    expect(links.join()).not.toContain('a-secret');
  });
  it('says what is missing without a secret or a draft', () => {
    vi.stubEnv('CAR_PREVIEW_SECRET', '');
    expect(() => previewLinks(root, 7, 'https://example.org')).toThrow('draft');
    expect(() => previewLinks(root, newCar(root), 'https://example.org')).toThrow('CAR_PREVIEW_SECRET');
  });
});

describe('remove', () => {
  it('keeps the record, so the number is never used again', () => {
    removeCar(root, 7, '2026-12-27');
    expect(read('content/cars/7.json')).toMatchObject({ status: 'removed', removal: { date: '2026-12-27' } });
    expect(newCar(root)).toBe(8);
  });
  it('takes only a published car of the same model as replacement', () => {
    write({ ...exampleCar(), id: 8, status: 'published', name: 'Another model' }, 'content/cars/8.json');
    expect(() => removeCar(root, 7, '2026-12-27', 8)).toThrow('same model');
    expect(() => removeCar(root, 7, '2026-12-27', 99)).toThrow('99');
    write({ ...exampleCar(), id: 8, status: 'published' }, 'content/cars/8.json');
    removeCar(root, 7, '2026-12-27', 8);
    expect(read('content/cars/7.json').removal).toEqual({ date: '2026-12-27', replacement: 8 });
  });
  it('refuses a car that is not published', () => {
    expect(() => removeCar(root, 99, '2026-12-27')).toThrow('99');
  });
});
