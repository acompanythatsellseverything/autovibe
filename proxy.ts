import { randomUUID } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { allCars } from '@/lib/cars/catalogue';
import { route } from '@/lib/routing';

const cars = allCars().map(({ id, name, category, status, offers, removal }) => ({ id, name, category, status, offers, replacement: removal?.replacement }));

const OWN_REQUEST = 'x-own-request';
const ownKey = randomUUID();
const loadedPages = new Map<string, string>();

/**
 * A page of the site with a status of its own. Next.js always gives 200 to a page that proxy.ts
 * selects, and its notFound() sends an empty first HTML. So the finished page is fetched from this
 * server once, kept, and sent with the right status and its full content.
 */
async function pageWithStatus(path: string, status: number, request: NextRequest) {
  let html = loadedPages.get(path);
  if (!html) {
    const answer = await fetch(`http://127.0.0.1:${process.env.PORT}${path}`, { headers: { [OWN_REQUEST]: ownKey } }).catch(() => undefined);
    if (!answer?.ok) return NextResponse.rewrite(new URL(path, request.url));
    html = await answer.text();
    loadedPages.set(path, html);
  }
  return new NextResponse(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' } });
}

/** Languages, redirects and missing cars. The decision is made in lib/routing.ts, this file only carries it out. */
export function proxy(request: NextRequest) {
  if (request.headers.get(OWN_REQUEST) === ownKey) return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  const isPreview = request.cookies.has('__prerender_bypass');
  const decision = route(pathname, cars, isPreview);

  switch (decision.kind) {
    case 'pass':
      return NextResponse.next();
    case 'rewrite':
      return NextResponse.rewrite(new URL(decision.to + search, request.url));
    case 'redirect':
      return NextResponse.redirect(new URL(decision.to + search, request.url), decision.status);
    case 'missing':
      return pageWithStatus(decision.to, 404, request);
    case 'gone':
      return pageWithStatus(decision.to, 410, request);
  }
}

export const config = {
  matcher: ['/((?!api/|_next/|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|mp4|webm|pdf|txt|xml|json|woff|woff2|ttf|otf|css|js|map)$).*)'],
};
