// The texts of the guide, the subscription page, the Valencia page and the home page (content/pages.json).
// Used by the site and by scripts/texts.mjs. A missing text stops the build: there is no other language instead.
import { z } from 'zod';

const text = z.string().trim().min(1);

const link = z.strictObject({ href: text, text });

/** Call to action at the end of a section. The address of a button is a page or the word "whatsapp". */
const cta = z.union([
  z.strictObject({ line: text, button: link }),
  // `before` and `after` are the words around the link, with their spaces
  z.strictObject({ before: z.string(), link, after: z.string() }),
  z.strictObject({ heading: text, button: link }),
]);

const section = z.strictObject({
  /** Address of the section inside its page, only where a link leads to it. */
  id: text.optional(),
  heading: text,
  answer: text,
  /** The driver rule, directly below the answer. */
  rule: text.optional(),
  blocks: z.array(z.union([z.strictObject({ text }), z.strictObject({ list: z.array(text).min(1), steps: z.boolean().optional() })])),
  cta: cta.optional(),
});

const base = {
  /** Day of the last change of these texts, for the sitemap. */
  updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  title: text,
  description: text,
  sections: z.array(section).min(1),
  links: z.array(z.strictObject({ href: z.string().startsWith('/'), text })).min(1),
};

const inFourLanguages = (/** @type {z.ZodRawShape} */ own) => {
  const page = z.strictObject({ ...base, ...own });
  return z.strictObject({ es: page, en: page, uk: page, ru: page });
};

const pagesSchema = z.strictObject({
  requisitos: inFourLanguages({ h1: text, opening: text, crumb: text, button: text }),
  suscripcion: inFourLanguages({ h1: text, opening: text, jump: text }),
  valencia: inFourLanguages({ h1: text, opening: text, crumb: text, list: z.strictObject({ note: text, empty: text }) }),
  home: inFourLanguages({}),
});

/**
 * What a page can have. Which page must have which text is checked above.
 * @typedef {z.infer<typeof section>} Section
 * @typedef {{ updated: string, title: string, description: string, sections: Section[], links: { href: string, text: string }[],
 *   h1?: string, opening?: string, crumb?: string, button?: string, jump?: string, list?: { note: string, empty: string } }} PageTexts
 * @typedef {'requisitos' | 'suscripcion' | 'valencia' | 'home'} PageName
 * @typedef {Record<PageName, Record<'es' | 'en' | 'uk' | 'ru', PageTexts>>} Pages
 */

/** Stops with the name of every missing or unknown text. @returns {Pages} */
export function checkPages(/** @type {unknown} */ pages) {
  const result = pagesSchema.safeParse(pages);
  if (!result.success) throw new Error(`The page texts have problems:\n${result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n')}`);
  return /** @type {Pages} */ (/** @type {unknown} */ (result.data));
}
