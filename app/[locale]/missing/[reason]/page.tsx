import type { Metadata } from 'next';
import MissingPage from '@/components/MissingPage';
import { carsFor } from '@/lib/cars/catalogue';
import { currentLocale } from '@/lib/i18n/current';
import { translator } from '@/lib/i18n/messages';

const REASONS = ['page', 'car', 'offer'] as const;
type Props = { params: Promise<{ reason: string }> };

// proxy.ts answers a missing address with this page and the status 404
export const dynamicParams = false;
export const generateStaticParams = () => REASONS.map((reason) => ({ reason }));

const reasonOf = async ({ params }: Props) => {
  const { reason } = await params;
  return REASONS.find((r) => r === reason) ?? 'page';
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const t = translator(await currentLocale());
  return { title: `${t(`missing.${await reasonOf(props)}.title`)} | AutoVibe`, description: null, robots: { index: false } };
}

export default async function Page(props: Props) {
  const cars = carsFor('suscripcion').filter((car) => car.featured).slice(0, 3);
  return <MissingPage reason={await reasonOf(props)} offer="suscripcion" cars={cars} />;
}
