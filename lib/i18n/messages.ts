import { defaultLocale, type Locale } from './locales';
import { lookUp, type Messages } from './look-up';
import { translations } from './translations';

const withFallback = (messages: Messages, fallback: Messages): Messages =>
  Object.fromEntries(
    Object.entries({ ...fallback, ...messages }).map(([key, value]) => {
      const other = fallback[key];
      return [key, typeof value === 'object' && typeof other === 'object' ? withFallback(value, other) : value];
    }),
  );

const inLanguage = (locale: Locale) => withFallback(translations[locale], translations[defaultLocale]);

/** Texts of one language for the components in the browser. The legal texts stay on the server. */
export function browserMessages(locale: Locale): Messages {
  return Object.fromEntries(Object.entries(inLanguage(locale)).filter(([key]) => key !== 'privacyPolicy' && key !== 'termsConditions'));
}

/** Text lookup for pages and metadata on the server. */
export function translator(locale: Locale) {
  const messages = inLanguage(locale);
  return (key: string): string => lookUp(messages, key) ?? key;
}
