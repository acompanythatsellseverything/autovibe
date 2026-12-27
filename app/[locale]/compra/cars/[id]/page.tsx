import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PurchaseCarDetailContent from '@/components/PurchaseCarDetailContent';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { carsFor, pageData } from '@/lib/cars/catalogue';
import { carForPage } from '@/lib/cars/for-page';
import { currentLocale } from '@/lib/i18n/current';
import { carJsonLd, carPageMetadata } from '@/lib/seo';

export const generateStaticParams = () => carsFor('compra').map((car) => ({ id: String(car.id) }));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const car = await carForPage((await params).id, 'compra');
  return car ? carPageMetadata(car, 'compra', await currentLocale()) : {};
}

export default async function CompraCarPage({ params }: { params: Promise<{ id: string }> }) {
  const locale = await currentLocale();
  const car = await carForPage((await params).id, 'compra');
  if (!car) notFound();

  return (
    <div className="min-h-screen bg-[#DFDBC8]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: carJsonLd(car, 'compra', locale) }} />
      <Header />
      <PurchaseCarDetailContent car={pageData(car, locale)} />
      <Footer />
    </div>
  );
}
