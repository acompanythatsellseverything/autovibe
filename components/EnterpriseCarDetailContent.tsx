'use client';

import Image from 'next/image';
import EnterpriseRentalConfig from './EnterpriseRentalConfig';
import { useI18n } from '@/lib/i18n/context';
import HowItWorks from './HowItWorks';
import ComparisonTable from './ComparisonTable';
import { useEffect, useState } from 'react';
import { trackViewContent } from '@/lib/analytics/events';
import type { CarPageData } from '@/lib/cars/catalogue';
import { dailyPrice } from '@/lib/cars/prices';
import CarDescription from './CarDescription';
import ImageGallery from './ImageGallery';

interface EnterpriseCarDetailContentProps {
  car: CarPageData;
}

export default function EnterpriseCarDetailContent({ car }: EnterpriseCarDetailContentProps) {
  const { t } = useI18n();
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);

  useEffect(() => {
    trackViewContent({
      content_name: car.name,
      content_category: 'empresas',
      content_type: 'vehicle',
      content_ids: [String(car.id)],
      value: car.prices.dailyInclVat,
      currency: 'EUR',
    });
  }, [car]);

  // The first picture is large, up to three more are small, all are in the gallery
  const [largePicture, ...otherPictures] = car.gallery;
  const smallPictures = otherPictures.slice(0, 3);

  const minDays = 1;
  const maxDays = 31;

  return (
    <main className="py-6 mt-[84px] md:mt-0 sm:py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Title and Price Section */}
        <div className="mb-6 sm:mb-8 grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-[1.55fr_1fr] items-start">
          <div role="heading" aria-level={1} className="hidden lg:block text-2xl sm:text-3xl md:text-4xl font-normal text-gray-900" style={{ fontFamily: 'Inter', paddingTop: '0.5rem' }}>
            {car.name}
          </div>
          
          <div className="flex flex-nowrap items-start gap-0.5 sm:gap-2">
            <div className="text-right flex-shrink-0">
              <div className="text-xs sm:text-base md:text-lg font-semibold text-gray-900 whitespace-nowrap">
                {minDays}-{maxDays} {t('carPage.dias')}
              </div>
              <div className="text-[9px] sm:text-xs md:text-sm font-normal text-gray-700 whitespace-nowrap">
                {t('carPage.duracionDisponible')}
              </div>
            </div>

            <div className="w-[1px] sm:w-[2px] h-8 sm:h-10 md:h-12 bg-[#B4B4B4] mx-0.5 sm:mx-1 md:mx-2 flex-shrink-0" />
            <div className="w-0.5 sm:w-2 md:w-4 flex-shrink-0" />

            <div className="text-left flex-shrink-0 ml-1 sm:ml-0">
              <div className="text-xs sm:text-base md:text-lg font-semibold text-gray-900 whitespace-nowrap">
                <span>{dailyPrice(car.prices.dailyInclVat ?? 0)}€</span>/{t('carPage.dia')}
              </div>
              <div className="text-[9px] sm:text-xs md:text-sm font-normal text-gray-700 whitespace-nowrap text-right">
                {t('carPage.masIva')}
              </div>
            </div>
            
            <div className="flex-1" />
            
            <button 
              onClick={() => {
                const formElement = document.getElementById('rental-form');
                if (formElement) {
                  formElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }}
              className="bg-[#FB3B55] text-white px-2.5 sm:px-5 md:px-6 lg:px-8 py-1.5 sm:py-2.5 md:py-2.5 lg:py-3 rounded-md sm:rounded-lg font-semibold text-[11px] sm:text-sm md:text-base lg:text-lg hover:bg-[#E02A44] transition-colors flex-shrink-0"
            >
              {t('carPage.continuar')}
            </button>
          </div>
        </div>
      </div>

      <div className="mb-6 sm:mb-8 h-[2px] bg-[#B4B4B4] w-full" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h1 className="lg:hidden text-2xl sm:text-3xl md:text-4xl font-normal text-gray-900 mb-4" style={{ fontFamily: 'Inter' }}>
          {car.name}
        </h1>

        <div className="mb-8 sm:mb-10 md:mb-12 grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-[1.55fr_1fr] items-start">
          <div className="h-full flex flex-col">
            <div
              className="relative mb-3 sm:mb-4 overflow-hidden rounded-xl sm:rounded-2xl img-skeleton h-[300px] sm:h-[350px] md:h-[400px] lg:h-[450px] cursor-pointer"
              onClick={() => { setGalleryIndex(0); setGalleryOpen(true); }}
            >
              <Image
                src={largePicture}
                alt={car.name}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 66vw"
                priority
              />
            </div>

            {smallPictures.length > 0 && (
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                {smallPictures.map((picture, thumbIndex) => (
                  <div
                    key={picture}
                    className="relative aspect-[16/9] overflow-visible rounded-md sm:rounded-lg cursor-pointer"
                    onClick={() => { setGalleryIndex(thumbIndex + 1); setGalleryOpen(true); }}
                  >
                    <div className="relative h-full w-full rounded-md sm:rounded-lg img-skeleton" style={{ boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)' }}>
                        <Image
                          src={picture}
                          alt={`${car.name} ${thumbIndex + 2}`}
                          fill
                          className="object-cover rounded-md sm:rounded-lg"
                          sizes="(max-width: 1024px) 33vw, 22vw"
                        />
                      </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="h-full flex">
            <EnterpriseRentalConfig car={car} />
          </div>
        </div>

        <div className="mb-8 sm:mb-10 md:mb-12">
          <h2 className="mb-3 sm:mb-4 text-2xl sm:text-2.5xl md:text-3xl font-semibold text-gray-900">
            {car.heading}
          </h2>
          <CarDescription text={car.description} />
        </div>
      </div>
      <div className="mt-8 sm:mt-0">
        <HowItWorks />
      </div>
      <ComparisonTable />
      <ImageGallery
        images={car.gallery}
        alt={car.name}
        initialIndex={galleryIndex}
        isOpen={galleryOpen}
        onClose={() => setGalleryOpen(false)}
      />
    </main>
  );
}
