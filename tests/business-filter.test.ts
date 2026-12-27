import { expect, it } from 'vitest';
import { locales } from '@/lib/i18n/locales';
import { translator } from '@/lib/i18n/messages';

it.each(locales)('the price filter of the business list names the price per day, in the words of the car page: %s', (locale) => {
  const t = translator(locale);
  expect(t('pages.empresas.cuotaMensual')).toBe(t('carPage.precioDia'));
  expect(t('pages.suscripcion.cuotaMensual')).not.toBe(t('carPage.precioDia'));
});
