'use client';

import { Unbounded, Zen_Dots } from 'next/font/google';
import { coverPrice } from '@/lib/cars/cover-price';
import type { Offer } from '@/lib/cars/types';
import { useI18n } from '@/lib/i18n/context';

// Zen Dots is the font of the painted prices. It has no Cyrillic letters, they come from Unbounded.
// Both have the SIL Open Font License 1.1 and are served by this site.
const zenDots = Zen_Dots({ variable: '--font-zen-dots', weight: '400', subsets: ['latin'], preload: false, adjustFontFallback: false });
const unbounded = Unbounded({ variable: '--font-unbounded', weight: '500', subsets: ['cyrillic'], preload: false, adjustFontFallback: false });

interface CoverPriceProps {
  /** Price of the card, from `cardData`. */
  price: number;
  offer: Offer;
  /** True where the card names the price again as text: this one is then only drawn, so that it is read once. */
  decorative?: boolean;
  className?: string;
}

/** Price on top of a cover, above "Valencia". Its box must have the place and size of the square picture. */
export default function CoverPrice({ price, offer, decorative = false, className = 'inset-0' }: CoverPriceProps) {
  const { t } = useI18n();
  const text = coverPrice(price, offer, t);
  if (!text) return null;

  const words = (value: string) => (decorative ? { 'data-text': value } : { children: value });
  return (
    <span className={`cover-price ${zenDots.variable} ${unbounded.variable} ${className}`} aria-hidden={decorative || undefined}>
      <span className="cover-price-from" {...words(text.from)} />{' '}
      <span className="cover-price-line" style={{ fontSize: `${text.size}cqw` }}>
        <span className="cover-price-amount" {...words(text.amount)} />
        {text.tax && <> <span className="cover-price-tax" {...words(text.tax)} /></>}
      </span>
    </span>
  );
}
