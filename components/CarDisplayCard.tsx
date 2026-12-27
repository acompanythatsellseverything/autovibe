'use client';

import Image from 'next/image';
import Link from '@/components/LocalizedLink';
import type { CarCardData } from '@/lib/cars/catalogue';

interface CarDisplayCardProps {
  car: CarCardData;
  /** Offer the card leads to, for example /compra. */
  basePath: string;
  /** True for cards that are visible at once: their pictures load without waiting. */
  first?: boolean;
}

/** Card of a car: cover of the offer, name and one line of text. */
export default function CarDisplayCard({ car, basePath, first = false }: CarDisplayCardProps) {
  return (
    <Link href={`${basePath}/cars/${car.id}`} className="flex flex-col w-full h-full cursor-pointer">
      {/* Картинка машины - квадратная, полностью видна */}
      <div className="relative w-full aspect-square mb-4 rounded-xl overflow-hidden flex-shrink-0">
        <div className="w-full h-full p-2 box-border flex items-center justify-center rounded-xl overflow-hidden">
          {/* The requested width is well above the shown one (342 to 384 px), so that the text in the covers stays sharp */}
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
