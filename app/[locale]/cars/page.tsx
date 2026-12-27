import type { Metadata } from 'next';
import CarCard from '@/components/CarCard';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { cardData, carsFor } from '@/lib/cars/catalogue';
import { currentLocale } from '@/lib/i18n/current';
import { translator } from '@/lib/i18n/messages';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await currentLocale();
  const t = translator(locale);
  return pageMetadata({
    path: '/cars',
    locale,
    title: `${t('header.suscripcion')} · ${t('pages.suscripcion.title')} | AutoVibe`,
    description: t('pages.suscripcion.subtitle'),
  });
}

export default async function CarsPage() {
  const locale = await currentLocale();
  const t = translator(locale);
  const cars = carsFor('suscripcion').map((car) => ({ ...cardData(car, 'suscripcion', locale), location: car.location }));

  return (
    <div className="min-h-screen bg-[#DFDBC8]">
      <Header />
      {/* Spacer for fixed header on mobile */}
      <div className="h-20 sm:h-24 md:h-28 lg:h-0"></div>
      <main className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h1 className="mb-8 text-4xl font-bold text-gray-900">{t('allCars.title')}</h1>
          {cars.length > 0 ? (
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {cars.map((car) => (
                <CarCard key={car.id} car={car} />
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-500">{t('allCars.none')}</div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
