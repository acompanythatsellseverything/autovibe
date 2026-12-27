import CarDisplayCard from '@/components/CarDisplayCard';
import Link from '@/components/LocalizedLink';
import type { CarCardData } from '@/lib/cars/catalogue';

/** Cars that can be taken from one month. `note` says what the price on the covers means; `empty` stands in place of the list. */
export default function MonthlyCars({ cars, note, empty }: { cars: CarCardData[]; note: string; empty: string }) {
  if (cars.length === 0) {
    return <p className="mx-auto max-w-2xl text-center text-lg"><Link href="/suscripcion" className="text-gray-900 underline underline-offset-4 hover:text-[#FB3B55]">{empty}</Link></p>;
  }
  return (
    <>
      <p className="mb-6 text-center text-base text-gray-900">{note}</p>
      <div className="grid grid-cols-1 justify-items-center gap-6 sm:grid-cols-2 sm:justify-items-stretch sm:gap-8 lg:grid-cols-3">
        {cars.map((car, index) => <CarDisplayCard key={car.id} car={car} offer="suscripcion" first={index < 3} />)}
      </div>
    </>
  );
}
