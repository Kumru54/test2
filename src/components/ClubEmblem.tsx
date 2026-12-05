import React from 'react';

interface ClubEmblemProps {
  prefix: string;
  number: string;
  suffix: string;
}

export const ClubEmblem: React.FC<ClubEmblemProps> = ({ prefix, number, suffix }) => {
  return (
    <div className="flex flex-col items-center justify-center select-none text-center px-2 py-2">
      <div className="flex items-center justify-center gap-1.5 sm:gap-2">
        <span className="font-display font-extrabold tracking-wide text-white text-xl sm:text-2xl lg:text-[1.7rem] drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)] leading-none">
          {prefix}
        </span>
        {/* Small green/white 14-style billiard ball badge */}
        <span className="relative inline-flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gradient-to-br from-emerald-400 via-emerald-600 to-emerald-900 border border-white/70 shadow-[0_2px_6px_rgba(0,0,0,0.5)] shrink-0">
          <span className="w-3 h-3 rounded-full bg-white flex items-center justify-center text-[7px] font-bold text-slate-900 leading-none">
            {number.slice(0, 2) || '54'}
          </span>
        </span>
        {number && (
          <span className="font-display font-extrabold tracking-tight text-white text-xl sm:text-2xl lg:text-[1.7rem] drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)] leading-none">
            {number}
          </span>
        )}
      </div>
      {suffix && (
        <span className="font-display font-extrabold tracking-wider text-white text-xl sm:text-2xl lg:text-[1.75rem] drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)] leading-tight mt-0.5">
          {suffix}
        </span>
      )}
    </div>
  );
};
