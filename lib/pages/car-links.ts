/** Place of the cars on /suscripcion and on the Valencia page, below heading and text. */
export const CAR_LIST_ID = 'coches';

const CAR_LISTS = ['/suscripcion', '/alquiler-coche-por-meses/valencia'];

/** The same address, but for a car list the place where its cars are visible. */
export const toCars = (href: string) => (CAR_LISTS.includes(href) ? `${href}#${CAR_LIST_ID}` : href);
