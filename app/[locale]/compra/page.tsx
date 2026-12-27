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
    path: '/compra',
    locale,
    title: `${t('pages.compra.title')} | AutoVibe`,
    description: t('pages.compra.subtitle'),
  });
}

export default async function CompraPage() {
  const locale = await currentLocale();
  return (
    <div className="min-h-screen bg-[#DFDBC8]">
      <Header />
      <CarList offer="compra" cars={cardsFor('compra', locale)} maximum={listMaximum('compra')} />
      <Footer />
    </div>
  );
}
