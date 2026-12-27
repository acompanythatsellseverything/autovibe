import Link from '@/components/LocalizedLink';
import type { Crumb } from '@/lib/seo';

/** Way from the home page to this one. The same words stand in the page data. */
export default function Breadcrumb({ trail }: { trail: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 text-sm text-gray-700">
      <ol className="flex flex-wrap gap-x-2 gap-y-1">
        {trail.map(({ name, path }, n) => (
          <li key={path} className="flex gap-2">
            {n > 0 && <span aria-hidden="true">/</span>}
            {n < trail.length - 1 ? <Link href={path} className="underline underline-offset-2 hover:text-[#FB3B55]">{name}</Link> : <span aria-current="page">{name}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
