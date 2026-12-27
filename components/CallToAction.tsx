import { PRIMARY_BUTTON } from '@/components/buttons';
import CarDisplayCard from '@/components/CarDisplayCard';
import Link from '@/components/LocalizedLink';
import WhatsAppButton from '@/components/WhatsAppButton';
import type { CarCardData } from '@/lib/cars/catalogue';
import { toCars } from '@/lib/pages/car-links';
import type { Section } from '@/lib/pages/texts';

type Cta = NonNullable<Section['cta']>;

/** What the reader can do next, at the end of a section: a button, a sentence with a link, or some cars with a button. */
export default function CallToAction({ cta, cars }: { cta: Cta; cars: CarCardData[] }) {
  if ('link' in cta) {
    return (
      <p>
        {cta.before}
        <Link href={toCars(cta.link.href)} className="font-medium text-[#603361] underline decoration-2 underline-offset-4 hover:text-[#4D2850]">{cta.link.text}</Link>
        {cta.after}
      </p>
    );
  }
  const { href, text } = cta.button;
  const line = 'line' in cta ? cta.line : cars.length > 0 && cta.heading;
  return (
    <div className="space-y-4 pt-2">
      {line && <p className="font-medium text-[#0C0C0C]">{line}</p>}
      {'heading' in cta && cars.length > 0 && (
        // On phones the cars stand side by side and move with the finger, so that the text goes on soon
        <ul className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0">
          {cars.map((car) => <li key={car.id} className="w-[62%] shrink-0 snap-start sm:w-auto"><CarDisplayCard car={car} offer="suscripcion" /></li>)}
        </ul>
      )}
      {href === 'whatsapp'
        ? <WhatsAppButton placement="guide_section" secondary>{text}</WhatsAppButton>
        : <Link href={toCars(href)} className={`${PRIMARY_BUTTON} w-full sm:w-auto`}>{text}</Link>}
    </div>
  );
}
