/** Structured data of one page. "<" is written so that no text can end the script. */
export default function JsonLd({ data }: { data: object[] }) {
  return data.map((entry, n) => <script key={n} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(entry).replace(/</g, '\\u003c') }} />);
}
