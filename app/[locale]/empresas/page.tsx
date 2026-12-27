import type { Metadata } from 'next';
import CarList from '@/components/CarList';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { cardsFor, listMaximum } from '@/lib/cars/catalogue';
import { currentLocale } from '@/lib/i18n/current';
import { translator } from '@/lib/i18n/messages';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await currentLocale();
  const t = translator(locale);
  return pageMetadata({
    path: '/empresas',
    locale,
    title: `${t('pages.empresas.title')} | AutoVibe`,
    description: t('pages.empresas.subtitle'),
  });
}

export default async function EmpresasPage() {
  const locale = await currentLocale();
  return (
    <div className="min-h-screen bg-[#DFDBC8]">
      <Header />
      <CarList offer="empresas" cars={cardsFor('empresas', locale)} maximum={listMaximum('empresas')} />
      <Footer />
    </div>
  );
}
