import { cookies, draftMode } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { isPreviewToken, PREVIEW_COOKIE, readDraft } from '@/lib/cars/preview.mjs';
import { OFFERS } from '@/lib/cars/schema.mjs';
import { defaultLocale, isLocale } from '@/lib/i18n/locales';

/** Opens the preview of a draft: /api/preview/<number>/<key>?language=en&offer=compra. The browser that opened it sees the draft of this car, and of no other. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string; token: string }> }) {
  const { id, token } = await params;
  const draft = isPreviewToken(token, id) ? readDraft(id) : undefined;
  if (!draft) return new NextResponse('Not found', { status: 404, headers: { 'X-Robots-Tag': 'noindex' } });

  const query = request.nextUrl.searchParams;
  const language = query.get('language') ?? undefined;
  const wanted = query.get('offer');
  const offer = OFFERS.find((o) => o === wanted && draft.offers[o]) ?? OFFERS.find((o) => draft.offers[o]);
  (await draftMode()).enable();
  (await cookies()).set(PREVIEW_COOKIE, `${id}.${token}`, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' });
  return new NextResponse(null, {
    status: 307,
    headers: { Location: `/${isLocale(language) ? language : defaultLocale}/${offer}/cars/${id}`, 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-store' },
  });
}
