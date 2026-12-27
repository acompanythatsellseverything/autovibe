import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/send-email/route';
import { POST as callback } from '@/app/api/send-callback-request/route';

/** The enquiry route sends to Telegram. No request leaves the test. */
const sent: { url: string; body: Record<string, string> }[] = [];
const enquire = (body: unknown) =>
  POST(new NextRequest('https://autovibe.es/api/send-email', { method: 'POST', body: JSON.stringify(body) }));
const contact = { carName: 'Fiat 500', name: 'Test', phone: '+34 600 000 000' };
const telegramText = () => sent.find(({ url }) => url.includes('telegram'))?.body.text ?? '';

beforeEach(() => {
  sent.length = 0;
  vi.stubEnv('TELEGRAM_BOT_TOKEN', 'test');
  vi.stubEnv('TELEGRAM_CHAT_ID', '1');
  for (const name of ['RECIPIENT_EMAIL', 'CONTACT_EMAIL', 'META_PIXEL_ID', 'META_ACCESS_TOKEN']) vi.stubEnv(name, '');
  vi.stubGlobal('fetch', async (url: string, init: { body: string }) => {
    sent.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response('{"ok":true}');
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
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
