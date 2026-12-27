import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import HomeHero from '@/components/HomeHero';
import { I18nProvider } from '@/lib/i18n/context';
import { locales } from '@/lib/i18n/locales';
import { browserMessages } from '@/lib/i18n/messages';

vi.mock('next/navigation', () => ({ usePathname: () => '/es', useRouter: () => ({}) }));

it.each(locales)('the button of the home page leads to the subscription cars: %s', (locale) => {
  const html = renderToStaticMarkup(createElement(I18nProvider, { locale, messages: browserMessages(locale) } as React.ComponentProps<typeof I18nProvider>, createElement(HomeHero)));
  expect(html.match(/href="([^"]+)"/)?.[1]).toBe(`/${locale}/suscripcion`);
});
