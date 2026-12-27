import { describe, expect, it } from 'vitest';
import { fullPhone, isInternational, metaPhone, phoneInput } from '@/lib/phone';

/** What the field holds when the visitor types the number sign by sign. */
const typed = (text: string) => [...text].reduce((value, sign) => phoneInput(value + sign), '');

describe('phone number of the enquiry forms', () => {
  it.each([
    ['612 345 678', '+34 612 345 678', '34612345678'],
    ['+34 612 345 678', '+34 612 345 678', '34612345678'],
    ['+34612345678', '+34 612345678', '34612345678'],
    ['0034 612 345 678', '+34 612 345 678', '34612345678'],
    ['(+34) 612 345 678', '+34 612 345 678', '34612345678'],
    ['+380 67 123 4567', '+380 67 123 4567', '380671234567'],
    ['0049 151 23456789', '0049 151 23456789', '4915123456789'],
    ['+7 999 123-45-67', '+7 999 123-45-67', '79991234567'],
    ['+44 (20) 7946 0958', '+44 (20) 7946 0958', '442079460958'],
  ])('%s is sent as %s, typed or pasted', (text, sent, meta) => {
    expect(fullPhone(phoneInput(text))).toBe(sent);
    expect(fullPhone(typed(text))).toBe(sent);
    expect(metaPhone(sent)).toBe(meta);
  });

  it('shows the Spanish prefix only while no other country code is typed', () => {
    for (const text of ['', '612', '+34 612', '0034 612']) expect(isInternational(phoneInput(text))).toBe(false);
    for (const text of ['+', '+3', '+380 67', '0049']) expect(isInternational(phoneInput(text))).toBe(true);
  });

  it('keeps up to 15 digits and drops letters and invisible signs', () => {
    expect(phoneInput('+123456789012345678')).toBe('+123456789012345');
    expect(phoneInput('00123456789012345678')).toBe('00123456789012345');
    expect(phoneInput('1234567890123456')).toBe('123456789012345');
    expect(phoneInput('\u202a+380 67 abc 1+2\u202c')).toBe('+380 67  12');
    expect(phoneInput(`+380${' '.repeat(100)}`).length).toBeLessThanOrEqual(30);
  });

  it('gives Meta the country code for a number without one', () => {
    expect(metaPhone('600 000 000')).toBe('34600000000');
    expect(metaPhone(' +380 67 123 4567 ')).toBe('380671234567');
  });
});
