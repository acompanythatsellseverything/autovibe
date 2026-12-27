import type { Metadata } from 'next';
import { currentLocale } from '@/lib/i18n/current';
import { translator } from '@/lib/i18n/messages';
import { pageMetadata } from '@/lib/seo';
import Footer from '@/components/Footer';
import ElClubContent from '@/components/ElClubContent';
import PageHero from '@/components/PageHero';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await currentLocale();
  const t = translator(locale);
  return pageMetadata({
    path: '/el-club',
    locale,
    title: `${t('pages.elClub.hero.title')} | AutoVibe`,
    description: t('pages.elClub.hero.subtitle'),
  });
}

export default function ElClubPage() {
  return (
    <div className="min-h-screen bg-[#DFDBC8]">
      <PageHero phonePicture="/img/elclub_mobile.png" desktopPicture="/img/elcub.jpg" alt="El Club" position="object-bottom" />
      <main className="pb-0">
        <ElClubContent />
      </main>
      <Footer />
    </div>
  );
}
