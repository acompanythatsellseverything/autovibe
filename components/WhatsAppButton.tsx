'use client';

import { trackContactClick } from '@/lib/analytics/events';

/** Button to the WhatsApp number of the site. `placement` names its place in the statistics. */
export default function WhatsAppButton({ placement, children }: { placement: string; children: React.ReactNode }) {
  return (
    <a
      href="https://api.whatsapp.com/send?phone=34613295610"
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackContactClick({ contact_method: 'whatsapp', placement })}
      className="inline-block rounded-2xl bg-[#603361] px-6 py-3 text-center text-white transition-colors hover:bg-[#4D2850]"
    >
      {children}
    </a>
  );
}
