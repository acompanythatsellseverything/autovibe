import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { translator } from '@/lib/i18n/messages';

describe('no down payment and no deposit', () => {
  it.each([
    ['es', 'Sin entrada ni depósito'],
    ['en', 'No down payment, no deposit'],
    ['uk', 'Без першого внеску та депозиту'],
    ['ru', 'Без первого взноса и депозита'],
  ] as const)('is said the same way in the comparison table: %s', (locale, text) => {
    expect(translator(locale)('comparison.features.sinEntrada')).toBe(text);
  });
  it('is said in llms.txt', () => {
    expect(fs.readFileSync('public/llms.txt', 'utf8')).toMatch(/no down payment, no deposit/i);
  });
});
