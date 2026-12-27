import fs from 'node:fs';
import path from 'node:path';
import type { Locale } from '@/lib/i18n/locales';
import { checkPages, type PageName, type PageTexts } from './schema.mjs';

export type { PageName, PageTexts, Section } from './schema.mjs';

/**
 * Read from the disk, so these texts stay on the server and are not sent with every page.
 * scripts/texts.mjs writes the file. Never edit it by hand.
 */
const pages = checkPages(JSON.parse(fs.readFileSync(path.join(process.cwd(), 'content/pages.json'), 'utf8')));

export const pageTexts = (page: PageName, locale: Locale): PageTexts => pages[page][locale];
