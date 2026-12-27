import type { Metadata } from 'next';
import type { Car, Offer } from '@/lib/cars/types';
import { pictureUrl } from '@/lib/cars/catalogue';
import { dailyPrice } from '@/lib/cars/prices';
import { defaultLocale, locales, localizedPath, type Locale } from '@/lib/i18n/locales';
import type { Section } from '@/lib/pages/texts';

export const SITE_URL = 'https://autovibe.es';
export const SITE_NAME = 'AutoVibe';

const OG_LOCALE: Record<Locale, string> = { es: 'es_ES', en: 'en_GB', uk: 'uk_UA', ru: 'ru_RU' };

function hreflangAlternates(path: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const l of locales) out[l] = SITE_URL + localizedPath(path, l);
  out['x-default'] = SITE_URL + localizedPath(path, defaultLocale);
  return out;
}

export function pageMetadata(opts: {
  path: string;
  locale: Locale;
  title: string;
  description: string;
  image?: string;
  noindex?: boolean;
}): Metadata {
  const url = SITE_URL + localizedPath(opts.path, opts.locale);
  const image = opts.image ?? `${SITE_URL}/AutoVibeLogo.png`;
  return {
    title: opts.title,
    description: opts.description,
    alternates: { canonical: url, languages: hreflangAlternates(opts.path) },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      locale: OG_LOCALE[opts.locale],
      url,
      title: opts.title,
      description: opts.description,
      images: [{ url: image }],
    },
    twitter: { card: 'summary_large_image', title: opts.title, description: opts.description, images: [image] },
    ...(opts.noindex ? { robots: { index: false, follow: false } } : {}),
  };
}
/** Site-wide Organization + WebSite structured data. */
export const organizationJsonLd = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': ['Organization', 'AutoRental'],
      '@id': `${SITE_URL}/#organization`,
      name: SITE_NAME,
      legalName: 'AUTOVIBESPAIN S.L.',
      url: SITE_URL,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/AutoVibeLogo.png` },
      description: 'Suscripción de coches sin líos. Coches por suscripción, compra y alquiler flexible para empresas en España.',
      areaServed: [
        { '@type': 'Country', name: 'Spain' },
        { '@type': 'City', name: 'Valencia' },
        { '@type': 'City', name: 'Barcelona' },
        { '@type': 'City', name: 'Madrid' },
      ],
      sameAs: [
        'https://www.instagram.com/auto_vibe_sl/',
        'https://www.tiktok.com/@autovibe_bogdan',
        'https://www.youtube.com/@autovibe-spain',
      ],
      parentOrganization: {
        '@type': 'Organization',
        '@id': 'https://actse.ltd/#org',
        name: 'A Company That Sells Everything LLC',
        url: 'https://actse.ltd/',
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      inLanguage: ['es', 'en', 'uk', 'ru'],
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
  ],
});

/** One step of the way to a page: its name and its address without the language. */
export type Crumb = { name: string; path: string };

export const breadcrumbData = (trail: Crumb[], locale: Locale) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: trail.map(({ name, path }, n) => ({ '@type': 'ListItem', position: n + 1, name, item: SITE_URL + localizedPath(path, locale) })),
});

/** The sections whose heading is a question, with the first answer and the driver rule in the words of the page. */
export const faqData = (sections: Section[], locale: Locale) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  inLanguage: locale,
  mainEntity: sections
    .filter(({ heading }) => heading.endsWith('?'))
    .map(({ heading, answer, rule }) => ({ '@type': 'Question', name: heading, acceptedAnswer: { '@type': 'Answer', text: rule ? `${answer} ${rule}` : answer } })),
});

/** What the company does in a city. No price and no street address: the page names neither here. */
export const serviceData = ({ name, path, city }: { name: string; path: string; city: string }, locale: Locale) => ({
  '@context': 'https://schema.org',
  '@type': 'Service',
  name,
  url: SITE_URL + localizedPath(path, locale),
  provider: { '@id': `${SITE_URL}/#organization` },
  areaServed: { '@type': 'City', name: city },
});

const CAR_TITLE: Record<Locale, Record<Offer, (n: string) => string>> = {
  es: { suscripcion: (n) => `${n} por suscripción`, compra: (n) => `Comprar ${n}`, empresas: (n) => `${n} para empresas` },
  en: { suscripcion: (n) => `${n} subscription`, compra: (n) => `Buy ${n}`, empresas: (n) => `${n} for business` },
  ru: { suscripcion: (n) => `${n} по подписке`, compra: (n) => `Купить ${n}`, empresas: (n) => `${n} для бизнеса` },
  uk: { suscripcion: (n) => `${n} за підпискою`, compra: (n) => `Купити ${n}`, empresas: (n) => `${n} для бізнесу` },
};

const CAR_DESC: Record<Locale, Record<Offer, (n: string, price?: number) => string>> = {
  es: {
    suscripcion: (n, p) => `${n} por suscripción${p ? ` desde ${p} €/mes` : ''}, todo incluido: seguro, mantenimiento e impuestos.`,
    compra: (n, p) => `${n} en venta${p ? ` por ${p} €` : ''}, con garantía incluida.`,
    empresas: (n, p) => `Alquiler flexible de ${n} para empresas${p ? ` desde ${p} €/día` : ''}.`,
  },
  en: {
    suscripcion: (n, p) => `${n} on subscription in Spain${p ? ` from €${p}/month` : ''}, all inclusive: insurance, maintenance and taxes.`,
    compra: (n, p) => `${n} for sale in Spain${p ? ` at €${p}` : ''}, warranty included.`,
    empresas: (n, p) => `Flexible ${n} rental for companies in Spain${p ? ` from €${p}/day` : ''}.`,
  },
  ru: {
    suscripcion: (n, p) => `${n} по подписке в Испании${p ? ` от ${p} €/мес` : ''}, всё включено: страховка, обслуживание и налоги.`,
    compra: (n, p) => `${n} в продаже в Испании${p ? ` за ${p} €` : ''}, с гарантией.`,
    empresas: (n, p) => `Гибкая аренда ${n} для компаний в Испании${p ? ` от ${p} €/день` : ''}.`,
  },
  uk: {
    suscripcion: (n, p) => `${n} за підпискою в Іспанії${p ? ` від ${p} €/міс` : ''}, усе включено: страхування, обслуговування та податки.`,
    compra: (n, p) => `${n} у продажу в Іспанії${p ? ` за ${p} €` : ''}, з гарантією.`,
    empresas: (n, p) => `Гнучка оренда ${n} для компаній в Іспанії${p ? ` від ${p} €/день` : ''}.`,
  },
};

/** The price a car page shows first, in euros: per month or in total with VAT, per day without VAT. */
function shownPrice({ prices }: Car, offer: Offer): number | undefined {
  if (offer === 'compra') return prices.purchase;
  if (offer === 'empresas') return prices.dailyInclVat && dailyPrice(prices.dailyInclVat);
  return prices.subscriptionBase && prices.subscriptionBase - prices.subscriptionDiscount;
}

const coverUrl = (car: Car, offer: Offer) => SITE_URL + pictureUrl(car, car.pictures.covers[offer].file);

/**
 * Metadata of a car page. Each offer and each language has its own title and description,
 * so the three pages of one car are not duplicates.
 */
export function carPageMetadata(car: Car, offer: Offer, locale: Locale): Metadata {
  const lead = CAR_DESC[locale][offer](car.name, shownPrice(car, offer));
  return pageMetadata({
    path: `/${offer}/cars/${car.id}`,
    locale,
    title: `${CAR_TITLE[locale][offer](car.name)} | AutoVibe`,
    description: (locale === 'es' ? `${lead} ${car.texts.es.summary}` : lead).slice(0, 160),
    image: coverUrl(car, offer),
    noindex: car.status !== 'published',
  });
}

/**
 * Structured data of a car page. It states only what the page shows: the price with its unit and
 * its VAT note. Without a price there is no offer, and nothing is said about stock.
 */
export function carJsonLd(car: Car, offer: Offer, locale: Locale): string {
  const price = shownPrice(car, offer);
  const unitCode = { suscripcion: 'MON', empresas: 'DAY', compra: undefined }[offer];
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': ['Product', 'Car'],
    name: car.name,
    brand: { '@type': 'Brand', name: car.brand },
    model: car.texts[locale].model ?? car.model,
    description: car.texts[locale].summary,
    image: coverUrl(car, offer),
    ...(price && {
      offers: {
        '@type': 'Offer',
        url: SITE_URL + localizedPath(`/${offer}/cars/${car.id}`, locale),
        price,
        priceCurrency: 'EUR',
        priceSpecification: {
          '@type': unitCode ? 'UnitPriceSpecification' : 'PriceSpecification',
          price,
          priceCurrency: 'EUR',
          valueAddedTaxIncluded: offer !== 'empresas',
          ...(unitCode && { unitCode, referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode } }),
        },
        seller: { '@id': `${SITE_URL}/#organization` },
      },
    }),
  });
}
