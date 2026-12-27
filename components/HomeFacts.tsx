import Link from '@/components/LocalizedLink';
import type { PageTexts } from '@/lib/pages/texts';

/** The offer in short, below the cars of the home page, with the links to the three pages that explain it. */
export default function HomeFacts({ texts: { sections, links } }: { texts: PageTexts }) {
  const [{ heading, answer, blocks }] = sections;
  return (
    <section className="bg-[#DFDBC8] pb-8 sm:pb-10 md:pb-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 rounded-2xl border-2 border-black p-6 sm:p-8 lg:grid-cols-[3fr_2fr] lg:gap-12">
          <div>
            <h2 className="mb-4 text-[25px] font-bold leading-tight text-gray-900">{heading}</h2>
            <div className="max-w-2xl space-y-3 text-base leading-relaxed text-gray-900 md:text-lg md:leading-relaxed">
              <p>{answer}</p>
              {blocks.map((block, n) => 'text' in block && <p key={n}>{block.text}</p>)}
            </div>
          </div>
          <ul className="flex flex-col justify-center gap-3">
            {links.map(({ href, text }) => (
              <li key={href}>
                <Link href={href} className="block rounded-2xl bg-[#603361] px-6 py-3 text-center text-white transition-colors hover:bg-[#4D2850]">{text}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
