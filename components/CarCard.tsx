'use client';

import Image from 'next/image';
import CoverPrice from '@/components/CoverPrice';
import Link from '@/components/LocalizedLink';
import type { CarCardData } from '@/lib/cars/catalogue';
import { useI18n } from '@/lib/i18n/context';

/** Card on the page with all cars: cover, text, monthly price and city. */
export default function CarCard({ car }: { car: CarCardData & { location: string } }) {
  const { t } = useI18n();

  return (
    <div className="group relative overflow-hidden rounded-2xl bg-white shadow-lg transition-transform hover:scale-105">
      {/* Neon Ring Effect */}
      <div className="absolute -inset-2 rounded-2xl bg-gradient-to-r from-red-500 via-blue-500 to-red-500 opacity-20 blur-xl transition-opacity group-hover:opacity-40" />
      
      <div className="relative">
        {/* Car Image with Neon Ring Frame */}
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl">
          <Image
            src={car.cover}
            alt={car.name}
            fill
            sizes="(max-width: 768px) 100vw, 540px"
            quality={80}
            className="object-cover rounded-xl"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          {/* The picture is a square, cut off above and below */}
          <CoverPrice price={car.price} offer="suscripcion" decorative className="inset-x-0 top-1/2 aspect-square -translate-y-1/2" />
        </div>

        {/* Content */}
        <div className="pl-2 pt-6 pb-6">
          <h3 className="mb-2 text-xl font-bold text-gray-900 line-clamp-2">
            {car.name}
          </h3>
          <p className="mb-4 text-sm text-gray-600 line-clamp-3">
            {car.summary}
          </p>
          
          {/* Price and Location */}
          <div className="mb-4 space-y-2">
            <div className="flex items-baseline space-x-2">
              <span className="text-sm font-medium text-orange-500">{t('carPage.desde')}</span>
              <span className="text-3xl font-bold text-orange-500">
                €{car.price}{`/${t('carPage.mes')}`}
              </span>
            </div>
            <div className="text-lg font-semibold text-blue-500">
              {car.location}
            </div>
          </div>

          <Link
            href={`/suscripcion/cars/${car.id}`}
            className="block w-full rounded-lg bg-purple-600 px-4 py-3 text-center font-semibold text-white transition-colors hover:bg-purple-700"
          >
            {t('allCars.details')}
          </Link>
        </div>
      </div>
    </div>
  );
}
