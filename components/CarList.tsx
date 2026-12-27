'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import type { CarCardData } from '@/lib/cars/catalogue';
import type { Offer } from '@/lib/cars/types';
import CarDisplayCard from './CarDisplayCard';
import DoubleRangeSlider from './DoubleRangeSlider';
import Link from '@/components/LocalizedLink';
import { RightArr } from './icons/RightArr';
import { CAR_LIST_ID } from '@/lib/pages/car-links';
import { useI18n } from '@/lib/i18n/context';

interface CarListProps {
  offer: Offer;
  cars: CarCardData[];
  /** Upper end of the price filter. */
  maximum: number;
  /** First heading, where it is not the general one of the offer. */
  heading?: string;
  /** Short text between the second line and the buttons. */
  intro?: React.ReactNode;
  /** What follows below the cars. */
  children?: React.ReactNode;
}

/** The three offers as buttons above the list, in the same order on every list. */
const OFFER_BUTTONS = [
  { offer: 'suscripcion', href: '/suscripcion?type=larga', icon: '/icons/Calendar.svg', iconAlt: 'Calendar', title: 'permanenciaLarga', text: 'permanenciaLargaDesc' },
  { offer: 'empresas', href: '/empresas', icon: '/icons/schedule.svg', iconAlt: 'Schedule', title: 'permanenciaCorta', text: 'permanenciaCortaDesc' },
  { offer: 'compra', href: '/compra', icon: '/icons/directions_car.svg', iconAlt: 'Car', title: 'comprarCoche', text: 'comprarCocheDesc' },
] as const;

const SORT_TYPES = ['price-asc', 'price-desc', 'name-asc', 'name-desc'] as const;
type SortType = (typeof SORT_TYPES)[number];

const COMPARE: Record<SortType, (a: CarCardData, b: CarCardData) => number> = {
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  'name-asc': (a, b) => a.name.localeCompare(b.name),
  'name-desc': (a, b) => b.name.localeCompare(a.name),
};

/** List of the cars of one offer with price filter and sorting. All cars are in the first HTML. */
export default function CarList({ offer, cars, maximum, heading, intro, children }: CarListProps) {
  const { t: translate } = useI18n();
  const t = (key: string) => translate(`pages.${offer}.${key}`);
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(maximum);
  const [sortType, setSortType] = useState<SortType>('price-asc');

  const shownCars = useMemo(
    () => cars.filter(({ price }) => price >= minPrice && price <= maxPrice).sort(COMPARE[sortType]),
    [cars, minPrice, maxPrice, sortType],
  );

  return (
    <main className="py-8 lg:pt-8">
      {/* Spacer for fixed header on mobile */}
      <div className="h-20 sm:h-24 md:h-28 lg:h-0"></div>
      {/* Reviews Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mb-8 mt-2 lg:mt-0">
        <div className="text-center">
          <div className="flex items-center justify-center gap-2">
            <div className="flex items-center">
              <span className="text-yellow-400 text-xl">★★★★</span>
              <span className="text-gray-300 text-xl">★</span>
            </div>
            <span className="text-sm text-gray-700">{t('reviews')}</span>
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
          </div>
        </div>
      </section>

      {/* Text Section */}
      <section className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${intro ? 'mb-5 md:mb-12' : 'mb-12'}`}>
        <div className="text-center">
          <h1 className="mb-4 text-2xl md:text-[40px] font-medium text-gray-900" style={{ fontFamily: 'Inter', fontWeight: 500, lineHeight: '100%', letterSpacing: '0%' }}>
            {heading ?? t('title')}
          </h1>
          <p className="text-base md:text-[30px] text-black" style={{ fontFamily: 'Inter', fontWeight: 200, lineHeight: '100%', letterSpacing: '0%' }}>
            {t('subtitle')}
          </p>
          {intro}
        </div>
      </section>

      {/* Filters Section - Suscripción/Compra */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mb-8">
        {/* Three filter buttons in a row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {OFFER_BUTTONS.map((button) => {
            const isActive = button.offer === offer;
            return (
              <Link
                key={button.offer}
                href={button.href}
                className={`relative bg-[#DFDBC8] rounded-[20px] border-[2px] p-4 transition-all ${isActive ? 'border-[#FB3B55]' : 'border-black'}`}
              >
                {isActive && (
                  <span className="absolute bg-[#FB3B55] text-white text-xs px-2 py-1 rounded-2xl whitespace-nowrap" style={{ top: '-2px', right: '-2px' }}>
                    {t('vamos')}
                  </span>
                )}
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-3">
                    <Image src={button.icon} alt={button.iconAlt} width={24} height={24} className="w-6 h-6" />
                    <div className="text-left">
                      <div className="text-gray-900 font-medium">{t(button.title)}</div>
                      <div className={`text-sm ${button.offer === 'compra' ? 'text-gray-900' : 'text-black'}`}>{t(button.text)}</div>
                    </div>
                  </div>
                  {!isActive && (
                    <svg width="24" height="24" viewBox="0 0 50 50" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <RightArr />
                    </svg>
                  )}
                </div>
              </Link>
            );
          })}
        </div>

        {/* Price Slider and Sort Filter below. Links to the cars lead here: filter and first cars are visible together */}
        <div id={CAR_LIST_ID} className="scroll-mt-24 sm:scroll-mt-28 md:scroll-mt-32 flex flex-col md:flex-row gap-8 items-end">
          {/* Price Slider - Left - размером с одну колонку машин (ширина одной карточки из сетки 3 колонки) */}
          <div className="w-full md:max-w-[calc((100%-4rem)/3)]">
            <DoubleRangeSlider
              min={0}
              max={maximum}
              minValue={minPrice}
              maxValue={maxPrice}
              onChange={(min, max) => {
                setMinPrice(min);
                setMaxPrice(max);
              }}
              label={t(offer === 'compra' ? 'filterPrecio' : 'cuotaMensual')}
            />
          </div>

          {/* Sort Filter - Right - заканчивается где заканчивается третья машина */}
          <div className="w-full md:w-auto flex items-center justify-between md:ml-auto">
            <button
              onClick={() => setSortType(SORT_TYPES[(SORT_TYPES.indexOf(sortType) + 1) % SORT_TYPES.length])}
              className="text-sm text-gray-900 flex items-center gap-1 no-underline w-full md:w-auto"
            >
              <span className="flex items-center gap-1">
                <span>↓↑</span>
                <span>{t('ordenarPor')}</span>
              </span>
              <span className="font-bold ml-auto md:ml-0">
                {t(sortType.startsWith('price') ? 'precio' : 'nombre')}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Сетка машин - 3 в ряд, равномерно распределенные */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16">
        {shownCars.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 justify-items-center sm:justify-items-stretch">
            {shownCars.map((car, index) => (
              <CarDisplayCard key={car.id} car={car} offer={offer} first={index < 3} />
            ))}
          </div>
        ) : (
          <div className="text-center text-gray-500 py-16">
            {t('noCoches')}
          </div>
        )}
      </section>
      {children}
    </main>
  );
}
