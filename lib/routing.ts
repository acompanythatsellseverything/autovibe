import type { Car, Offer } from '@/lib/cars/types';
import { defaultLocale, isLocale, localizedPath } from '@/lib/i18n/locales';

/** What the routing needs to know about a car. */
export type RouteCar = Pick<Car, 'id' | 'name' | 'category' | 'status' | 'offers'> & { replacement?: number };

export type Route =
  | { kind: 'pass' }
  | { kind: 'rewrite'; to: string }
  | { kind: 'redirect'; to: string; status: 301 | 308 }
  /** Shows the page `to` with the status 404 or 410. */
  | { kind: 'missing' | 'gone'; to: string };

const OFFERS: readonly string[] = ['suscripcion', 'compra', 'empresas'];
const PAGES = [...OFFERS, 'cars', 'el-club', 'privacy-policy', 'terms-and-conditions', 'success'];
/** Fixed pages with a two-part address. The first part alone needs no page of its own. */
const TWO_PART_PAGES = ['suscripcion/requisitos', 'alquiler-coche-por-meses/valencia'];

const isOnOffer = (car: RouteCar | undefined, offer: Offer) => car?.status === 'published' && car.offers[offer];

/** The published car that replaces a removed one for this offer, also through several replacements. */
function replacementOf(cars: RouteCar[], car: RouteCar, offer: Offer) {
  const seen = new Set<number>();
  let next: RouteCar | undefined = car;
  while (next?.status === 'removed' && next.replacement && !seen.has(next.id)) {
    seen.add(next.id);
    const { replacement }: RouteCar = next;
    next = cars.find((c) => c.id === replacement);
  }
  return isOnOffer(next, offer) ? next : undefined;
}

/**
 * Decides what an address answers. Every address that means a page of the site reaches it with at most one redirect.
 * With `preview`, cars that are not published are passed on: the page itself checks the permission.
 */
export function route(pathname: string, cars: RouteCar[], preview = false): Route {
  if (pathname === '/') return { kind: 'rewrite', to: `/${defaultLocale}` };

  const segments = pathname.split('/').filter(Boolean);
  const locale = isLocale(segments[0]) ? segments[0] : defaultLocale;
  const [section, ...rest] = isLocale(segments[0]) ? segments.slice(1) : segments;
  const missing = (page: string): Route => ({ kind: 'missing', to: `/${locale}/missing/${page}` });
  const servedAt = (path: string): Route => (path === pathname ? { kind: 'pass' } : { kind: 'redirect', to: path, status: 308 });

  if (!section) return servedAt(localizedPath('/', locale));
  const page = [section, ...rest].join('/');
  if (TWO_PART_PAGES.includes(page)) return servedAt(`/${locale}/${page}`);
  if (!PAGES.includes(section)) return missing('page');
  if (rest.length === 0) return servedAt(`/${locale}/${section}`);

  // A car: /suscripcion/cars/18, or the short form /cars/18 for the subscription.
  const short = section === 'cars';
  if (short ? rest.length !== 1 : !OFFERS.includes(section) || rest[0] !== 'cars' || rest.length !== 2) return missing('page');
  const offer = (short ? 'suscripcion' : section) as Offer;
  const id = rest[rest.length - 1];
  const car = cars.find((c) => String(c.id) === id);
  const address = `/${locale}/${offer}/cars/${id}`;

  if (preview && /^[1-9]\d*$/.test(id)) return servedAt(address);
  if (!car || car.status === 'draft') return missing('car');
  if (!car.offers[offer]) return missing('offer');
  if (car.status === 'published') return servedAt(address);
  const replacement = replacementOf(cars, car, offer);
  if (replacement) return { kind: 'redirect', to: `/${locale}/${offer}/cars/${replacement.id}`, status: 301 };
  return { kind: 'gone', to: `/${locale}/gone/${offer}/${id}` };
}

/** Up to three cars on offer, those of the same category first. */
export function similarCars<T extends RouteCar>(cars: T[], id: number, offer: Offer): T[] {
  const category = cars.find((c) => c.id === id)?.category;
  const others = cars.filter((c) => c.id !== id && isOnOffer(c, offer));
  return [...others.filter((c) => c.category === category), ...others.filter((c) => c.category !== category)].slice(0, 3);
}
