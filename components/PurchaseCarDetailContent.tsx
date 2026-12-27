'use client';

import Image from 'next/image';
import PurchaseConfig from './PurchaseConfig';
import { useI18n } from '@/lib/i18n/context';
import HowItWorks from './HowItWorks';
import ComparisonTable from './ComparisonTable';
import { useEffect, useState } from 'react';
import { trackViewContent } from '@/lib/analytics/events';
import type { CarPageData } from '@/lib/cars/catalogue';
import CarDescription from './CarDescription';
import ImageGallery from './ImageGallery';

interface PurchaseCarDetailContentProps {
  car: CarPageData;
}

export default function PurchaseCarDetailContent({ car }: PurchaseCarDetailContentProps) {
  const { t } = useI18n();
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);

  useEffect(() => {
    trackViewContent({
      content_name: car.name,
      content_category: 'compra',
      content_type: 'vehicle',
      content_ids: [String(car.id)],
      value: car.prices.purchase,
      currency: 'EUR',
    });
  }, [car]);

  // The first picture is large, up to three more are small, all are in the gallery
  const [largePicture, ...otherPictures] = car.gallery;
  const smallPictures = otherPictures.slice(0, 3);

  return (
    <main className="py-6 mt-[84px] md:mt-0 sm:py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Title and Price Section */}
        <div className="mb-6 sm:mb-8 grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-[1.55fr_1fr] items-start">
          <div role="heading" aria-level={1} className="hidden lg:block text-2xl sm:text-3xl md:text-4xl font-normal text-gray-900" style={{ fontFamily: 'Inter', paddingTop: '0.5rem' }}>
            {car.name}
          </div>

          <div className="flex flex-nowrap items-center justify-between gap-3 sm:gap-4 md:justify-end">
            <div className="text-left flex-shrink-0 md:text-right">
              <div className="text-xs sm:text-base md:text-lg font-semibold text-gray-900 whitespace-nowrap">
                <span>{car.prices.purchase}€</span>
              </div>
              <div className="text-[9px] sm:text-xs md:text-sm font-normal text-gray-700 whitespace-nowrap">
                {t('carPage.ivaIncl')}
              </div>
            </div>

            <button
              onClick={() => {
                const formElement = document.getElementById('purchase-form');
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

        {/* Main content grid with aligned form and images */}
        <div className="mb-8 sm:mb-10 md:mb-12 grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-[1.55fr_1fr] items-stretch">
          {/* Image section - expands when form flips */}
          {/* Image section — locked to 700px */}
          <div className="md:h-[720px] h-[300] flex flex-col">
            {/* Main Image */}
            <div
              className="relative flex-[4] overflow-hidden rounded-xl sm:rounded-2xl img-skeleton cursor-pointer"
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

            {/* Thumbnails */}
            {smallPictures.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2 flex-[1]">
                {smallPictures.map((picture, thumbIndex) => (
                  <div
                    key={picture}
                    className="relative overflow-hidden rounded-lg cursor-pointer img-skeleton"
                    style={{ boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)' }}
                    onClick={() => { setGalleryIndex(thumbIndex + 1); setGalleryOpen(true); }}
                  >
                    <Image
                      src={picture}
                      alt={`${car.name} ${thumbIndex + 2}`}
                      fill
                      className="object-cover"
                      sizes="(max-width: 1024px) 33vw, 22vw"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>


          {/* Form section - properly aligned */}
          <div className="h-full flex lg:self-stretch">
            <PurchaseConfig car={car} />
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
