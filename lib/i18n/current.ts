import { locale } from 'next/root-params';
import { defaultLocale, isLocale, type Locale } from './locales';

/** Language of the page: the first part of its address. For server components and metadata. */
export async function currentLocale(): Promise<Locale> {
  const value = await locale();
  return isLocale(value) ? value : defaultLocale;
}
