export const locales = ['es', 'en', 'uk', 'ru'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'es';

export const isLocale = (value: string | undefined): value is Locale => (locales as readonly (string | undefined)[]).includes(value);

/** Public address of a page in a language. The Spanish home page is "/", everything else has its language in front. */
export function localizedPath(path: string, locale: Locale): string {
  if (path === '/') return locale === defaultLocale ? '/' : `/${locale}`;
  return `/${locale}${path}`;
}
