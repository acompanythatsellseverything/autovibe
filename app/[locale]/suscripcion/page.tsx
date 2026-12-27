import type { Metadata } from 'next';
import CarList from '@/components/CarList';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import JsonLd from '@/components/JsonLd';
import TextSections, { TextLinks } from '@/components/TextSections';
import { cardsFor, listMaximum } from '@/lib/cars/catalogue';
import { currentLocale } from '@/lib/i18n/current';
import { translator } from '@/lib/i18n/messages';
import { pageTexts } from '@/lib/pages/texts';
import { breadcrumbData, faqData, pageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await currentLocale();
  const { title, description } = pageTexts('suscripcion', locale);
  return pageMetadata({ path: '/suscripcion', locale, title, description });
}

export default async function SuscripcionPage() {
  const locale = await currentLocale();
  const t = translator(locale);
  const { h1, opening, jump, sections, links } = pageTexts('suscripcion', locale);
  const whatYouBring = sections.find(({ rule }) => rule);
  const intro = (
    <p className="mx-auto mt-3 max-w-3xl text-[15px] leading-[22px] text-gray-900 md:mt-5 md:text-lg md:leading-relaxed">
      {opening}{' '}
      <a href={`#${whatYouBring?.id}`} className="font-medium text-[#603361] underline underline-offset-2 hover:text-[#4D2850]">{jump}</a>
    </p>
  );
  const trail = [{ name: t('header.inicio'), path: '/' }, { name: t('header.suscripcion'), path: '/suscripcion' }];

  return (
    <div className="min-h-screen bg-[#DFDBC8]">
      <JsonLd data={[breadcrumbData(trail, locale), faqData(sections, locale)]} />
      <Header />
      <CarList offer="suscripcion" cars={cardsFor('suscripcion', locale)} maximum={listMaximum('suscripcion')} heading={h1} intro={intro}>
        <div className="px-4 pb-8 sm:px-6 lg:px-8">
          <TextSections sections={sections} />
          <TextLinks links={links} />
        </div>
      </CarList>
      <Footer />
    </div>
  );
}
