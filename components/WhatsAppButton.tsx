'use client';

import { PRIMARY_BUTTON, SECONDARY_BUTTON } from '@/components/buttons';
import { trackContactClick } from '@/lib/analytics/events';

/** Button to the WhatsApp number of the site. `placement` names its place in the statistics. */
export default function WhatsAppButton({ placement, secondary = false, children }: { placement: string; secondary?: boolean; children: React.ReactNode }) {
  return (
    <a
      href="https://api.whatsapp.com/send?phone=34613295610"
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackContactClick({ contact_method: 'whatsapp', placement })}
      className={`${secondary ? SECONDARY_BUTTON : PRIMARY_BUTTON} w-full sm:w-auto`}
    >
      {children}
    </a>
  );
}
