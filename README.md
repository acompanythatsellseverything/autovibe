# AutoVibe website

Next.js website of AutoVibe with car subscription, sale and daily rental in Spanish, English, Ukrainian and Russian. The site needs no database and no other service to show its pages.

## Start

Node.js 20.9 or newer.

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # prices, car records, addresses, translations, car script
npm run build    # stops when a car record is wrong
npm run start
```

## Where things are

| Path | Content |
|---|---|
| `content/cars/<number>.json` | One record per car: texts in four languages, prices, offers, pictures |
| `public/media/cars/<number>/` | The original pictures of the car. The site sends smaller copies |
| `lib/cars/` | Record check, reading the records, price calculation |
| `lib/routing.ts`, `proxy.ts` | Languages, permanent redirects, missing and removed cars |
| `lib/i18n/translations.ts` | All texts of the site except the car texts and the texts of the next line. Every page gets them |
| `content/pages.json`, `lib/pages/` | Texts of the guide, `/suscripcion`, the Valencia page and the home page. They stay on the server |
| `scripts/texts.mjs` | Writes `content/pages.json` and a part of `public/llms.txt` from the writer's TSV files |
| `app/[locale]/` | The pages |
| `scripts/car.mjs` | Add, change, check, preview, publish and remove cars |
| `ops/` | Release, way back, web server settings |

## Cars

`node scripts/car.mjs help` lists the commands.

1. **New car:** `new` gives the number and an empty draft in `drafts/cars/<number>/`. Fill `car.json`, put the pictures beside it, run `check` until nothing is missing.
2. **Change a car:** `edit <number>` copies the published record into a draft. The published car stays as it is until `publish`.
3. **Preview:** `preview <number> <address>` prints secret links for every language and offer. The draft has to be on the computer that runs the site, and `CAR_PREVIEW_SECRET` has to be set there. `/api/preview/off` ends the preview.
4. **Publish:** `publish <number>` moves the draft into the site files. Then commit and release.
5. **Remove:** `remove <number>`. If the same model is offered again as another car, add its number: `remove 18 23`.

Drafts are not in git, because this repository is public. Never put internal notes, customer data or keys into a car record.

What an address answers:

| Case | Answer |
|---|---|
| Car on offer | 200 |
| Removed, the same model is offered as another car | 301 to that car |
| Removed | 410 with similar cars, in the language of the visitor |
| Unknown car, or an offer that is switched off | 404, in the language of the visitor |

The number of a removed car is never used again.

Covers are square pictures without a price. The site writes the price of the record on top of subscription and rental covers, above "Valencia" (`components/CoverPrice.tsx`). The daily rental price is written without VAT, as on the car page, with "+21% IVA" beside it. One picture can therefore serve all three offers. The old covers with a painted price stay in `public/media/cars/` and are listed in `tests/fixtures/old-priced-covers.txt`; no page uses them.

Rules for prices are in `lib/cars/prices.ts`. `tests/prices.test.ts` compares them with the prices the site showed in December 2026.

## Texts of the four pages

`node scripts/texts.mjs <folder>` reads the writer's TSV files and `llms-addition.txt` from that folder. Never edit `content/pages.json` by hand: change the TSV file and run the script again. A missing or unknown text stops the script and the build. Rows with `.cta.` are the calls to action at the end of a section: a line with a button, a sentence with a linked part, or three cars with a button. Each page and language keeps the day of its last text change, which goes into the sitemap.

## Environment variables

The site runs without them. They switch on contact forms, tracking and preview.

| Variable | Use |
|---|---|
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Enquiries by Telegram |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `SENDGRID_API_KEY`, `SENDGRID_FROM_EMAIL`, `CONTACT_EMAIL`, `RECIPIENT_EMAIL` | Enquiries by email |
| `NEXT_PUBLIC_GTM_ID` | Google Tag Manager, read during the build |
| `META_PIXEL_ID`, `META_ACCESS_TOKEN`, `META_TEST_EVENT_CODE` | Meta conversions |
| `CAR_PREVIEW_SECRET` | Long random text that switches on the preview of drafts |
| `CAR_DRAFTS_DIR` | Folder of the drafts, if not `drafts/cars` |

## Release

See `ops/README.md`.
