import type { Metadata } from 'next';
import { PRIMARY_BUTTON } from '@/components/buttons';
import Breadcrumb from '@/components/Breadcrumb';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import JsonLd from '@/components/JsonLd';
import Link from '@/components/LocalizedLink';
import TextSections, { TextLinks } from '@/components/TextSections';
import WhatsAppButton from '@/components/WhatsAppButton';
import { cheapestCards } from '@/lib/cars/catalogue';
import { currentLocale } from '@/lib/i18n/current';
import { translator } from '@/lib/i18n/messages';
import { toCars } from '@/lib/pages/car-links';
import { pageTexts } from '@/lib/pages/texts';
import { breadcrumbData, faqData, pageMetadata } from '@/lib/seo';

const PATH = '/suscripcion/requisitos';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await currentLocale();
  const { title, description } = pageTexts('requisitos', locale);
  return pageMetadata({ path: PATH, locale, title, description });
}

/** Guide: what a customer brings, how the subscription works, comparison with a lease. */
export default async function RequisitosPage() {
  const locale = await currentLocale();
  const t = translator(locale);
  const { h1, opening, crumb = '', button, sections, links } = pageTexts('requisitos', locale);
  const cars = links.find(({ href }) => href === '/suscripcion');
  const trail = [{ name: t('header.inicio'), path: '/' }, { name: t('header.suscripcion'), path: '/suscripcion' }, { name: crumb, path: PATH }];

  return (
    <div className="min-h-screen bg-[#DFDBC8]">
      <JsonLd data={[breadcrumbData(trail, locale), faqData(sections, locale)]} />
      <Header />
      {/* Spacer for fixed header on mobile */}
      <div className="h-20 sm:h-24 md:h-28 lg:h-0"></div>
      <main className="px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="mx-auto max-w-2xl">
          <Breadcrumb trail={trail} />
          <h1 className="mb-5 text-balance text-[28px] font-medium leading-tight text-gray-900 md:text-[40px]">{h1}</h1>
          <p className="mb-6 text-lg font-light leading-relaxed text-black md:text-[22px] md:leading-relaxed">{opening}</p>
          {/* Smaller letters on narrow phones keep the long Russian and Ukrainian words in one line */}
          <div className="mb-4 flex flex-col gap-3 max-[410px]:text-sm sm:flex-row">
            {cars && <Link href={toCars(cars.href)} className={PRIMARY_BUTTON}>{cars.text}</Link>}
            <WhatsAppButton placement="guide" secondary>{button}</WhatsAppButton>
          </div>
        </div>
        <TextSections sections={sections} cars={cheapestCards('suscripcion', locale, 3)} />
        <TextLinks links={links.map(({ href, text }) => ({ href: toCars(href), text }))} />
      </main>
      <div className="h-8"></div>
      <Footer />
    </div>
  );
}
