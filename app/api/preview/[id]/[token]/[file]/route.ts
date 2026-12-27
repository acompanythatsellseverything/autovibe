import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { draftsFolder, isPreviewToken, readDraft } from '@/lib/cars/preview.mjs';

const TYPES: Record<string, string> = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };

/** A picture of a draft: a new one from the folder of the draft, or one the published car already has. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string; token: string; file: string }> }) {
  const { id, token, file } = await params;
  const draft = isPreviewToken(token, id) ? readDraft(id) : undefined;
  const known = draft && [...Object.values(draft.pictures.covers), ...draft.pictures.gallery].some((picture) => picture.file === file);
  const found = known ? [path.join(draftsFolder(), id, file), path.join(process.cwd(), 'public/media/cars', id, file)].find((f) => fs.existsSync(f)) : undefined;
  if (!found) return new NextResponse('Not found', { status: 404 });
  return new NextResponse(new Uint8Array(fs.readFileSync(found)), {
    headers: { 'Content-Type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'X-Robots-Tag': 'noindex', 'Cache-Control': 'private, no-store' },
  });
}
