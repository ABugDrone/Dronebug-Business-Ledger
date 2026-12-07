import { useState } from 'react';

export const DEFAULT_LOGO_PATH = '/assets/aistudio/golden-kobo-plus.png';

interface BrandMarkProps {
  customLogoUrl?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function BrandMark({ customLogoUrl, size = 'md' }: BrandMarkProps) {
  const [failed, setFailed] = useState(false);

  const dims =
    size === 'sm'
      ? 'w-8 h-8 rounded-md'
      : size === 'lg'
        ? 'w-14 h-14 rounded-xl'
        : size === 'xl'
          ? 'w-24 h-24 rounded-xl'
          : 'w-10 h-10 rounded-lg';

  const activeSrc = customLogoUrl || DEFAULT_LOGO_PATH;

  if (failed) {
    return (
      <div
        className={`${dims} bg-[#064E2B] text-amber-300 flex items-center justify-center shrink-0 border border-amber-500/60 text-xs font-bold`}
        aria-label="Golden Kobo Plus Ledger logo"
      >
        GK
      </div>
    );
  }

  return (
    <div
      className={`${dims} bg-[#064E2B] border border-amber-500/60 overflow-hidden flex items-center justify-center shrink-0`}
    >
      <img
        src={activeSrc}
        alt="Golden Kobo Plus Ledger logo"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-contain"
      />
    </div>
  );
}
