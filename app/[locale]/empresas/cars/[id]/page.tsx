import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import EnterpriseCarDetailContent from '@/components/EnterpriseCarDetailContent';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { carsFor, pageData } from '@/lib/cars/catalogue';
import { carForPage } from '@/lib/cars/for-page';
import { currentLocale } from '@/lib/i18n/current';
import { carJsonLd, carPageMetadata } from '@/lib/seo';

export const generateStaticParams = () => carsFor('empresas').map((car) => ({ id: String(car.id) }));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const car = await carForPage((await params).id, 'empresas');
  return car ? carPageMetadata(car, 'empresas', await currentLocale()) : {};
}

export default async function EmpresasCarPage({ params }: { params: Promise<{ id: string }> }) {
  const locale = await currentLocale();
  const car = await carForPage((await params).id, 'empresas');
  if (!car) notFound();

  return (
    <div className="min-h-screen bg-[#DFDBC8]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: carJsonLd(car, 'empresas', locale) }} />
      <Header />
      <EnterpriseCarDetailContent car={pageData(car, locale)} />
      <Footer />
    </div>
  );
}
