/** Phone numbers of the enquiry forms. Without a country code a number is Spanish; + or 00 starts any other country. */
const SPAIN = /^\(?(?:\+|00)\s*34\)?/;
const COUNTRY_CODE = /^\(?(?:\+|00)/;
const MAX_DIGITS = 15; // the longest international number, without the 00
const MAX_LENGTH = 30;

export const isInternational = (value: string) => COUNTRY_CODE.test(value.trim());

/** What the field keeps of the typed or pasted text. The field shows +34 itself, so it is taken off here. */
export function phoneInput(text: string): string {
  const signs = text.replace(/[^\d\s+().-]/g, '').trimStart();
  const international = COUNTRY_CODE.test(signs) && !SPAIN.test(signs);
  const number = international ? signs : signs.replace(SPAIN, '').replace(/^[\s).-]+/, '');
  const maxDigits = MAX_DIGITS + (/^\(?00/.test(number) ? 2 : 0);
  let digits = 0;
  let kept = '';
  for (const sign of number.slice(0, MAX_LENGTH)) {
    if (sign === '+' && (!international || kept.includes('+') || digits)) continue;
    if (/\d/.test(sign) && ++digits > maxDigits) break;
    kept += sign;
  }
  return kept;
}

/** The complete number for the enquiry, as typed. */
export const fullPhone = (value: string) => (isInternational(value) ? value.trim() : `+34 ${value.trim()}`);

/** Meta compares digits with the country code, without + or 00. */
export const metaPhone = (phone: string) => fullPhone(phone).replace(/\D/g, '').replace(/^00/, '');
