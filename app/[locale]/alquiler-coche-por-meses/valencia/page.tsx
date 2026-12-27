import type { Metadata } from 'next';
import Breadcrumb from '@/components/Breadcrumb';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import JsonLd from '@/components/JsonLd';
import MonthlyCars from '@/components/MonthlyCars';
import TextSections, { TextLinks } from '@/components/TextSections';
import { monthlyCardsIn } from '@/lib/cars/catalogue';
import { currentLocale } from '@/lib/i18n/current';
import { translator } from '@/lib/i18n/messages';
import { CAR_LIST_ID } from '@/lib/pages/car-links';
import { pageTexts } from '@/lib/pages/texts';
import { breadcrumbData, faqData, pageMetadata, serviceData } from '@/lib/seo';

const PATH = '/alquiler-coche-por-meses/valencia';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await currentLocale();
  const { title, description } = pageTexts('valencia', locale);
  return pageMetadata({ path: PATH, locale, title, description });
}

/** Cars in Valencia from one month, with their price for one to three months. */
export default async function ValenciaPage() {
  const locale = await currentLocale();
  const { h1 = '', opening, crumb = '', list = { note: '', empty: '' }, sections, links } = pageTexts('valencia', locale);
  const trail = [{ name: translator(locale)('header.inicio'), path: '/' }, { name: crumb, path: PATH }];

  return (
    <div className="min-h-screen bg-[#DFDBC8]">
      <JsonLd data={[breadcrumbData(trail, locale), faqData(sections, locale), serviceData({ name: h1, path: PATH, city: 'Valencia' }, locale)]} />
      <Header />
      {/* Spacer for fixed header on mobile */}
      <div className="h-20 sm:h-24 md:h-28 lg:h-0"></div>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Breadcrumb trail={trail} />
        <div className="mx-auto mb-8 max-w-3xl text-center">
          <h1 className="mb-4 text-balance text-[28px] font-medium leading-tight text-gray-900 md:text-[40px]">{h1}</h1>
          <p className="text-base font-light leading-relaxed text-black md:text-[22px] md:leading-relaxed">{opening}</p>
        </div>
        <div id={CAR_LIST_ID} className="scroll-mt-24 sm:scroll-mt-28 md:scroll-mt-32">
          <MonthlyCars cars={monthlyCardsIn('Valencia', locale)} {...list} />
        </div>
        <div className="pt-8">
          <TextSections sections={sections} />
          <TextLinks links={links} />
        </div>
      </main>
      <div className="h-8"></div>
      <Footer />
    </div>
  );
}
