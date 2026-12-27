'use client';

import Image from 'next/image';
import Link from '@/components/LocalizedLink';
import CoverPrice from '@/components/CoverPrice';
import type { CarCardData } from '@/lib/cars/catalogue';
import type { Offer } from '@/lib/cars/types';

interface CarDisplayCardProps {
  car: CarCardData;
  /** Offer the card leads to. Subscription and daily rental have their price on the cover. */
  offer: Offer;
  /** True for cards that are visible at once: their pictures load without waiting. */
  first?: boolean;
}

/** Card of a car: cover of the offer, name and one line of text. */
export default function CarDisplayCard({ car, offer, first = false }: CarDisplayCardProps) {
  return (
    <Link href={`/${offer}/cars/${car.id}`} className="flex flex-col w-full h-full cursor-pointer">
      {/* Картинка машины - квадратная, полностью видна */}
      <div className="relative w-full aspect-square mb-4 rounded-xl overflow-hidden flex-shrink-0">
        <div className="absolute inset-2">
          {/* The requested width is well above the shown one (342 to 384 px), so that "Valencia" in the covers stays sharp */}
          <Image
            src={car.cover}
            alt={car.name}
            width={1000}
            height={1000}
            sizes="(max-width: 640px) 100vw, 540px"
            quality={80}
            loading={first ? 'eager' : 'lazy'}
            className="object-contain w-full h-full rounded-xl img-skeleton"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <CoverPrice price={car.price} offer={offer} />
        </div>
      </div>

      {/* Текст под картинкой - фиксированная высота для одинакового размера */}
      <div className="pl-2 flex-1 flex flex-col">
        <h3 className="mb-2 text-lg font-semibold text-gray-900 flex-shrink-0" style={{ fontFamily: 'Inter', fontWeight: 600, fontSize: '18px', lineHeight: '100%', letterSpacing: '0%' }}>
          {car.name}
        </h3>
        <p className="text-lg text-gray-900 flex-1" style={{ fontFamily: 'Inter', fontWeight: 300, fontSize: '18px', lineHeight: '100%', letterSpacing: '0%' }}>
          {car.summary}
        </p>
      </div>
    </Link>
  );
}
