import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/send-email/route';
import { POST as callback } from '@/app/api/send-callback-request/route';
import { POST as metaEvent } from '@/app/api/meta-conversions/route';

/** The enquiry route sends to Telegram. No request leaves the test. */
const sent: { url: string; body: Record<string, string> }[] = [];
const enquire = (body: unknown) =>
  POST(new NextRequest('https://autovibe.es/api/send-email', { method: 'POST', body: JSON.stringify(body) }));
const contact = { carName: 'Fiat 500', name: 'Test', phone: '+34 600 000 000' };
const callBack = (body: unknown) =>
  callback(new NextRequest('https://autovibe.es/api/send-callback-request', { method: 'POST', body: JSON.stringify(body) }));
const telegramText = () => sent.find(({ url }) => url.includes('telegram'))?.body.text ?? '';

let telegram: 'works' | 'refuses' | 'unreachable' = 'works';
let email: 'works' | 'unreachable' = 'works';

beforeEach(() => {
  sent.length = 0;
  telegram = email = 'works';
  vi.stubEnv('TELEGRAM_BOT_TOKEN', 'test');
  vi.stubEnv('TELEGRAM_CHAT_ID', '1');
  for (const name of ['RECIPIENT_EMAIL', 'CONTACT_EMAIL', 'META_PIXEL_ID', 'META_ACCESS_TOKEN']) vi.stubEnv(name, '');
  vi.stubGlobal('fetch', async (url: string, init: { body: string }) => {
    sent.push({ url: String(url), body: JSON.parse(init.body) });
    const state = String(url).includes('telegram') ? telegram : String(url).includes('resend') ? email : 'works';
    if (state === 'unreachable') throw new TypeError('fetch failed');
    if (state === 'refuses') return new Response('{"ok":false,"error_code":403,"description":"Forbidden"}', { status: 403 });
    return new Response('{"ok":true}');
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('enquiry route', () => {
  it('sends a subscription enquiry', async () => {
    const answer = await enquire({ ...contact, type: 'suscripcion', permanence: '12+', mileage: 800, finalPrice: 389 });
    expect(answer.status).toBe(200);
    expect(telegramText()).toContain('Suscripción');
    expect(telegramText()).toContain('<b>Permanencia:</b> 12+ meses');
    expect(telegramText()).toContain('<b>Kilometraje:</b> 800 km/mes');
    expect(telegramText()).toContain('<b>Cuota mensual:</b> 389€');
    expect(telegramText()).toContain('Teléfono: +34 600 000 000');
  });

  it('sends a rental enquiry', async () => {
    await enquire({ ...contact, type: 'empresas', rentalDays: 3, pricePerDay: 48, totalPrice: 144, email: 'a@example.com' });
    expect(telegramText()).toContain('<b>Duración:</b> 3 días');
    expect(telegramText()).toContain('<b>Precio por día:</b> 48€');
    expect(telegramText()).toContain('<b>Precio total:</b> 144€');
    expect(telegramText()).toContain('Email: a@example.com');
  });

  it('sends a purchase enquiry', async () => {
    await enquire({ ...contact, type: 'compra', purchaseOption: 'installment', price: 15000, installmentMonths: 48, monthlyPayment: 259 });
    expect(telegramText()).toContain('<b>Opción:</b> Financiación');
    expect(telegramText()).toContain('<b>Plazo:</b> 48 meses');
    expect(telegramText()).toContain('<b>Cuota mensual:</b> 259€');
  });

  it('sends signs that Telegram would read as HTML as plain text', async () => {
    await enquire({ ...contact, name: 'Ana <3 & Co', email: 'a<b@example.com' });
    expect(telegramText()).toContain('Nombre: Ana &lt;3 &amp; Co\n');
    expect(telegramText()).toContain('Email: a&lt;b@example.com\n');
    sent.length = 0;
    const answer = await callback(new NextRequest('https://autovibe.es/api/send-callback-request', { method: 'POST', body: JSON.stringify({ name: 'Ana <3', phone: '600000000' }) }));
    expect(answer.status).toBe(200);
    expect(telegramText()).toContain('</b> Ana &lt;3\n');
  });

  it('refuses an enquiry without a phone number or with a wrong email', async () => {
    expect((await enquire({ ...contact, phone: '' })).status).toBe(400);
    expect((await enquire({ ...contact, email: 'x' })).status).toBe(400);
    expect(sent).toEqual([]);
  });

  it('answers 500 when the request is not readable', async () => {
    const answer = await POST(new NextRequest('https://autovibe.es/api/send-email', { method: 'POST', body: '{' }));
    expect(answer.status).toBe(500);
    expect((await answer.json()).error).toMatch(/JSON/);
  });
});

describe('phone number', () => {
  it.each(['+34 612 345 678', '+380 67 123 4567', '0049 151 23456789', '+7 999 123-45-67'])('%s arrives as it was sent', async (phone) => {
    vi.stubEnv('RECIPIENT_EMAIL', 'team@example.com');
    vi.stubEnv('RESEND_API_KEY', 'test');
    await enquire({ ...contact, phone });
    expect(telegramText()).toContain(`Teléfono: ${phone}\n`);
    expect(sent.find(({ url }) => url.includes('resend'))?.body.text).toContain(`Teléfono: ${phone}\n`);
    sent.length = 0;
    await callBack({ name: 'Test', phone });
    expect(telegramText()).toContain(`</b> ${phone}\n`);
  });
});

/** The Meta settings are read when the module loads, so these tests load the routes again. */
describe('Lead event to Meta', () => {
  const sha = (text: string) => createHash('sha256').update(text).digest('hex');
  const leads = () => sent.filter(({ url }) => url.includes('facebook')).map(({ body }) => (body.data as unknown as { user_data: { ph: string } }[])[0].user_data.ph);
  const load = async () => {
    vi.resetModules();
    vi.stubEnv('META_PIXEL_ID', '1');
    vi.stubEnv('META_ACCESS_TOKEN', 'test');
    return {
      enquiry: (await import('@/app/api/send-email/route')).POST as typeof POST,
      callback: (await import('@/app/api/send-callback-request/route')).POST as typeof callback,
      event: (await import('@/app/api/meta-conversions/route')).POST as typeof metaEvent,
    };
  };
  const request = (body: unknown) => new NextRequest('https://autovibe.es/api/x', { method: 'POST', body: JSON.stringify(body) });

  it.each([['+34 612 345 678', '34612345678'], ['+380 67 123 4567', '380671234567'], ['0049 151 23456789', '4915123456789'], ['612 345 678', '34612345678']])('%s is hashed as %s', async (phone, digits) => {
    const routes = await load();
    await routes.enquiry(request({ ...contact, phone }));
    await routes.callback(request({ name: 'Test', phone }));
    await routes.event(request({ event_name: 'Lead', event_id: '1', user_data: { phone } }));
    expect(leads()).toEqual([sha(digits), sha(digits), sha(digits)]);
  });

  it('is not sent for an enquiry that nobody received', async () => {
    const routes = await load();
    telegram = 'refuses';
    expect((await routes.enquiry(request(contact))).status).toBe(502);
    expect((await routes.callback(request({ name: 'Test', phone: '600000000' }))).status).toBe(502);
    expect(leads()).toEqual([]);
  });
});

describe('enquiry that nobody received', () => {
  it.each(['refuses', 'unreachable'] as const)('answers with an error when Telegram %s, and logs nothing personal', async (state) => {
    const log = vi.fn();
    for (const method of ['log', 'warn', 'error', 'info'] as const) vi.spyOn(console, method).mockImplementation(log);
    telegram = state;
    const person = { ...contact, name: 'Olena Personal', phone: '+380 67 123 4567', email: 'olena@example.com' };
    for (const answer of [await enquire(person), await callBack(person)]) {
      expect(answer.status).toBe(502);
      expect((await answer.json()).success).toBeUndefined();
    }
    expect(log).toHaveBeenCalled();
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/Olena|380|olena/);
  });

  it('answers with an error when Telegram is not set up', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubEnv('TELEGRAM_BOT_TOKEN', '');
    expect((await enquire(contact)).status).toBe(502);
  });

  it('is a success when only one of the two ways works', async () => {
    vi.stubEnv('RECIPIENT_EMAIL', 'team@example.com');
    vi.stubEnv('RESEND_API_KEY', 'test');
    telegram = 'refuses';
    expect((await enquire(contact)).status).toBe(200);
    telegram = 'works';
    email = 'unreachable';
    expect((await enquire(contact)).status).toBe(200);
  });

  it('writes no piece of an unreadable request to the log', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const route of [POST, callback]) await route(new NextRequest('https://autovibe.es/api/x', { method: 'POST', body: 'Olena +380' }));
    expect(log.mock.calls.flat().map((part) => (part instanceof Error ? part.message : String(part))).join(' ')).not.toMatch(/Olena/);
  });
});
