import React from 'react';

interface VrmPlateProps {
  vrm: string;
  variant?: 'rear' | 'front';
  size?: 'sm' | 'md';
}

export const VrmPlate: React.FC<VrmPlateProps> = ({
  vrm,
  variant = 'rear',
  size = 'sm',
}) => {
  const isYellow = variant === 'rear';
  const heightClasses = size === 'md' ? 'h-8 text-sm' : 'h-6 text-[11px]';
  const bandClasses = size === 'md' ? 'w-5 text-[8px]' : 'w-4 text-[7px]';

  return (
    <span
      className={`inline-flex items-stretch overflow-hidden rounded-[4px] border border-[#111827]/25 font-mono font-semibold tracking-[0.08em] tabular-nums select-all shrink-0 ${heightClasses} ${
        isYellow ? 'bg-[#F5D34B] text-[#111827]' : 'bg-white text-[#111827]'
      }`}
      aria-label={`UK registration ${vrm}`}
    >
      <span
        className={`flex items-center justify-center bg-[#1D4ED8] text-white font-sans font-semibold leading-none ${bandClasses}`}
        aria-hidden="true"
      >
        UK
      </span>
      <span className="flex items-center px-2 leading-none whitespace-nowrap">
        {vrm}
      </span>
    </span>
  );
};
