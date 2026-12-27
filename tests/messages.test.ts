import { describe, expect, it } from 'vitest';
import { lookUp } from '@/lib/i18n/look-up';
import { browserMessages, translator } from '@/lib/i18n/messages';

describe('texts', () => {
  it('come in the language of the page', () => {
    expect(translator('en')('header.compra')).toBe('Purchase');
    expect(lookUp(browserMessages('ru'), 'header.compra')).toBe('Продажа');
  });
  it('an unknown key shows itself', () => {
    expect(translator('en')('nothing.here')).toBe('nothing.here');
    expect(translator('en')('header')).toBe('header');
  });
  it('the browser gets no legal texts and one language only', () => {
    const text = JSON.stringify(browserMessages('en'));
    expect(text).not.toContain('privacyPolicy');
    expect(text).not.toContain('Alquiler');
    expect(text.length).toBeLessThan(30_000);
  });
  it.each(['es', 'en', 'uk', 'ru'] as const)('%s has the texts for missing pages', (locale) => {
    for (const page of ['page', 'car', 'offer', 'gone']) expect(translator(locale)(`missing.${page}.title`)).not.toContain('missing.');
  });
});
