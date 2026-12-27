import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import CarDetailContent from '@/components/CarDetailContent';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { carsFor, pageData } from '@/lib/cars/catalogue';
import { carForPage } from '@/lib/cars/for-page';
import { currentLocale } from '@/lib/i18n/current';
import { carJsonLd, carPageMetadata } from '@/lib/seo';

export const generateStaticParams = () => carsFor('suscripcion').map((car) => ({ id: String(car.id) }));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const car = await carForPage((await params).id, 'suscripcion');
  return car ? carPageMetadata(car, 'suscripcion', await currentLocale()) : {};
}

export default async function SuscripcionCarPage({ params }: { params: Promise<{ id: string }> }) {
  const locale = await currentLocale();
  const car = await carForPage((await params).id, 'suscripcion');
  if (!car) notFound();

  return (
    <div className="min-h-screen bg-[#DFDBC8]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: carJsonLd(car, 'suscripcion', locale) }} />
      <Header />
      <CarDetailContent car={pageData(car, locale)} />
      <Footer />
    </div>
  );
}
