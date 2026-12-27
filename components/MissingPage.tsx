import CarDisplayCard from '@/components/CarDisplayCard';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import Link from '@/components/LocalizedLink';
import { cardData } from '@/lib/cars/catalogue';
import type { Car, Offer } from '@/lib/cars/types';
import { currentLocale } from '@/lib/i18n/current';
import { translator } from '@/lib/i18n/messages';

const LISTS = ['suscripcion', 'compra', 'empresas'] as const;

interface MissingPageProps {
  reason: 'page' | 'car' | 'offer' | 'gone';
  offer: Offer;
  /** Cars to go on with. */
  cars: Car[];
}

/** Page for an address without content: what happened, the three lists and some cars on offer. */
export default async function MissingPage({ reason, offer, cars }: MissingPageProps) {
  const locale = await currentLocale();
  const t = translator(locale);

  return (
    <div className="min-h-screen bg-[#DFDBC8]">
      <Header />
      {/* Spacer for fixed header on mobile */}
      <div className="h-20 sm:h-24 md:h-28 lg:h-0"></div>
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="mb-4 text-2xl font-medium text-gray-900 md:text-[40px] md:leading-tight">{t(`missing.${reason}.title`)}</h1>
        <p className="mb-8 text-lg text-gray-900">{t(`missing.${reason}.text`)}</p>
        <div className="mb-12 flex flex-wrap gap-4">
          {LISTS.map((list) => (
            <Link key={list} href={`/${list}`} className="rounded-2xl bg-[#603361] px-6 py-3 text-white transition-colors hover:bg-[#4D2850]">
              {t(`header.${list}`)}
            </Link>
          ))}
        </div>
        <div className="grid grid-cols-1 justify-items-center gap-6 sm:grid-cols-2 sm:justify-items-stretch sm:gap-8 lg:grid-cols-3">
          {cars.map((car) => (
            <CarDisplayCard key={car.id} car={cardData(car, offer, locale)} basePath={`/${offer}`} />
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
