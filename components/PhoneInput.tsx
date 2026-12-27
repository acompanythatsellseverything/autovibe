import Image from 'next/image';
import { isInternational, phoneInput } from '@/lib/phone';

interface PhoneInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  flagCorners?: string;
}

/** Phone field of the car forms. The flag and +34 disappear while the visitor types another country code. */
export default function PhoneInput({ value, onChange, disabled, flagCorners = 'rounded-sm' }: PhoneInputProps) {
  const spanish = !isInternational(value);

  return (
    <div className="relative">
      {spanish && (
        <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-2 pointer-events-none z-10">
          <Image src="/icons/spain.png" alt="España" width={24} height={24} className={flagCorners} />
          <span className="text-gray-900 font-medium text-base">+34</span>
        </div>
      )}
      <input
        type="tel"
        id="phone"
        value={value}
        onChange={(e) => onChange(phoneInput(e.target.value))}
        className="w-full p-3 bg-white rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#603361]"
        style={{
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
          paddingLeft: spanish ? '82px' : undefined,
        }}
        placeholder="123 456 789"
        required
        disabled={disabled}
      />
    </div>
  );
}
