import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import MissingPage from '@/components/MissingPage';
import { allCars } from '@/lib/cars/catalogue';
import { OFFERS } from '@/lib/cars/schema.mjs';
import { currentLocale } from '@/lib/i18n/current';
import { translator } from '@/lib/i18n/messages';
import { similarCars } from '@/lib/routing';

type Props = { params: Promise<{ offer: string; id: string }> };

// proxy.ts answers the address of a removed car with this page and the status 410
export const generateStaticParams = () => allCars().filter((car) => car.status === 'removed').flatMap((car) => OFFERS.map((offer) => ({ offer, id: String(car.id) })));

export async function generateMetadata(): Promise<Metadata> {
  const t = translator(await currentLocale());
  return { title: `${t('missing.gone.title')} | AutoVibe`, description: null, robots: { index: false } };
}

export default async function Page({ params }: Props) {
  const { offer: offerInAddress, id } = await params;
  const offer = OFFERS.find((o) => o === offerInAddress);
  if (!offer) notFound();
  return <MissingPage reason="gone" offer={offer} cars={similarCars(allCars(), Number(id), offer)} />;
}
