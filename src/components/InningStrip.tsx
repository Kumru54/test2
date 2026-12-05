import React from 'react';
import { PlayerId } from '../types/scoreboard';

interface InningStripProps {
  player: PlayerId;
  innings: number[];
  currentInning: number;
  isActivePlayer: boolean;
  onOpenFullHistory: () => void;
}

const VISIBLE_SLOTS = 14;

export const InningStrip: React.FC<InningStripProps> = ({
  player,
  innings,
  currentInning,
  isActivePlayer,
  onOpenFullHistory,
}) => {
  const startInning = Math.max(1, currentInning - VISIBLE_SLOTS + 1);
  const slots = Array.from({ length: VISIBLE_SLOTS }, (_, i) => {
    const inningNum = startInning + i;
    const isFuture = inningNum > currentInning;
    const value = isFuture ? null : innings[inningNum - 1] ?? 0;
    const isCurrent = inningNum === currentInning;
    return { inningNum, value, isCurrent, isFuture };
  });

  // Right side (Player 2) mirrors right-to-left so current inning faces center!
  const orderedSlots = player === 1 ? slots : [...slots].reverse();

  return (
    <button
      type="button"
      onClick={onOpenFullHistory}
      title="Tüm ıstaka geçmişini görüntüle"
      className="w-full group text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-lg transition-opacity"
    >
      <div className="grid grid-cols-14 gap-1 sm:gap-1.5">
        {orderedSlots.map((slot) => {
          const isCurrentHighlight = slot.isCurrent;
          const showScore = slot.value !== null && slot.value > 0;
          return (
            <div key={slot.inningNum} className="flex flex-col items-center">
              <div
                className={`text-[10px] sm:text-xs font-tabular leading-none mb-1 px-1 py-0.5 rounded-[3px] transition-colors ${
                  isCurrentHighlight
                    ? isActivePlayer
                      ? 'bg-white/30 text-white font-bold'
                      : 'bg-white/20 text-white/90 font-semibold'
                    : 'text-white/55 font-medium group-hover:text-white/80'
                }`}
              >
                {slot.inningNum}
              </div>
              <div
                className={`w-full aspect-[1/1.05] rounded-[4px] flex items-center justify-center font-score font-bold text-sm sm:text-base md:text-lg leading-none transition-colors ${
                  isCurrentHighlight ? 'inning-cell-active' : 'inning-cell'
                } ${
                  player === 1 ? 'text-white' : 'text-[#ffd000]'
                }`}
              >
                {showScore ? slot.value : ''}
              </div>
            </div>
          );
        })}
      </div>
    </button>
  );
};
