import CallToAction from '@/components/CallToAction';
import Link from '@/components/LocalizedLink';
import type { CarCardData } from '@/lib/cars/catalogue';
import type { PageTexts, Section } from '@/lib/pages/texts';

const LIST = 'space-y-2 pl-6 marker:text-[#FB3B55]';

function Block({ block }: { block: Section['blocks'][number] }) {
  if ('text' in block) return <p>{block.text}</p>;
  const items = block.list.map((item) => <li key={item} className="pl-1">{item}</li>);
  return block.steps ? <ol className={`list-decimal ${LIST} marker:font-medium`}>{items}</ol> : <ul className={`list-disc ${LIST}`}>{items}</ul>;
}

/** Sections of a text page: heading, first answer, driver rule, paragraphs and lists, then a call to action, which can show `cars`. All of it is open and in the first HTML. */
export default function TextSections({ sections, cars = [] }: { sections: Section[]; cars?: CarCardData[] }) {
  return (
    <div className="mx-auto max-w-2xl divide-y-2 divide-[#C4C4C4]">
      {sections.map(({ id, heading, answer, rule, blocks, cta }) => (
        // The header stays on top on phones, so a jump must stop below it
        <section key={heading} id={id} className="scroll-mt-20 py-8 sm:scroll-mt-24 md:scroll-mt-28 md:py-10 lg:scroll-mt-0">
          <h2 className="mb-4 text-balance text-[22px] font-medium leading-tight text-[#0C0C0C] md:text-[28px]">{heading}</h2>
          <div className="space-y-4 text-base font-normal leading-relaxed text-gray-800 md:text-lg md:leading-relaxed">
            <p className="font-medium text-[#0C0C0C]">{answer}</p>
            {rule && <p className="border-l-4 border-[#FB3B55] pl-4">{rule}</p>}
            {blocks.map((block, n) => <Block key={n} block={block} />)}
            {cta && <CallToAction cta={cta} cars={cars} />}
          </div>
        </section>
      ))}
    </div>
  );
}

/** Links to the other pages, one below the other and high enough for a finger. */
export function TextLinks({ links }: { links: PageTexts['links'] }) {
  return (
    <ul className="mx-auto flex max-w-2xl flex-col gap-3">
      {links.map(({ href, text }) => (
        <li key={href}>
          <Link href={href} className="flex items-center justify-between gap-4 rounded-[20px] border-2 border-black px-5 py-4 text-base font-medium leading-snug text-gray-900 transition-colors hover:border-[#FB3B55] md:text-lg">
            {text}
            <span aria-hidden="true" className="text-[#FB3B55]">→</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
