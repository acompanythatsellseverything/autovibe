// Reads and checks all car records. Used by the site, the scripts and the tests.
import fs from 'node:fs';
import path from 'node:path';
import { checkCar } from './schema.mjs';

/** @typedef {import('zod').infer<typeof import('./schema.mjs').carSchema>} Car */

/** All records of a folder, in the order of their numbers as text (10, 11, … 19, 2, 20 …), which is the order of the lists. */
export function loadCars(/** @type {string} */ folder) {
  /** @type {Car[]} */
  const cars = [];
  /** @type {string[]} */
  const problems = [];
  for (const file of fs.readdirSync(folder).filter((f) => f.endsWith('.json'))) {
    try {
      const car = JSON.parse(fs.readFileSync(path.join(folder, file), 'utf8'));
      if (`${car.id}.json` !== file) problems.push(`${file}: the file name must be the car number, which is ${car.id}`);
      problems.push(...checkCar(car).problems);
      cars.push(car);
    } catch (error) {
      problems.push(`${file}: ${error instanceof Error ? error.message : error}`);
    }
  }
  for (const car of cars) {
    const replacement = car.removal?.replacement;
    if (replacement && !cars.some((c) => c.id === replacement)) problems.push(`car ${car.id}: removal.replacement: car ${replacement} does not exist`);
  }
  if (problems.length) throw new Error(`The car records have problems:\n${problems.join('\n')}`);
  return cars.sort((a, b) => String(a.id).localeCompare(String(b.id)));
}
