'use client';

import React, { createContext, useContext, useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { isLocale, localizedPath, type Locale } from './locales';
import { lookUp, type Messages } from './look-up';

interface I18nContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

/** Gives the components the language of the page and its texts, which the server sends for this language only. */
export function I18nProvider({ locale, messages, children }: { locale: Locale; messages: Messages; children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const router = useRouter();

  const value = useMemo(
    () => ({
      locale,
      setLocale: (newLocale: Locale) => {
        const segments = pathname.split('/').filter(Boolean);
        const path = `/${(isLocale(segments[0]) ? segments.slice(1) : segments).join('/')}`;
        router.push(`${localizedPath(path, newLocale)}${window.location.search}${window.location.hash}`);
      },
      t: (key: string) => lookUp(messages, key) ?? key,
    }),
    [locale, messages, pathname, router],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (context === undefined) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return context;
}
