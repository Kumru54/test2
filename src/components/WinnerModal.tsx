import React from 'react';
import { Trophy, RotateCcw, Undo2 } from 'lucide-react';
import { MatchState, PlayerStats } from '../types/scoreboard';

interface WinnerModalProps {
  state: MatchState;
  p1Stats: PlayerStats;
  p2Stats: PlayerStats;
  onRematch: () => void;
  onUndoLast: () => void;
  onContinueEndless: () => void;
}

export const WinnerModal: React.FC<WinnerModalProps> = ({
  state,
  p1Stats,
  p2Stats,
  onRematch,
  onUndoLast,
  onContinueEndless,
}) => {
  if (!state.winner) return null;

  const isDraw = state.winner === 'DRAW';
  const winnerName =
    state.winner === 1 ? state.config.player1Name : state.config.player2Name;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#072663] border border-amber-300/50 shadow-2xl overflow-hidden text-white">
        <div className="p-7 text-center space-y-5">
          <div className="mx-auto w-14 h-14 rounded-full bg-amber-400/20 border border-amber-300/50 flex items-center justify-center text-amber-300">
            <Trophy className="w-7 h-7" />
          </div>

          <div>
            <p className="text-xs font-semibold tracking-widest text-cyan-300 uppercase">
              Maç Tamamlandı · {state.currentInning} Istaka
            </p>
            <h2 className="font-display text-3xl font-extrabold mt-1 text-white">
              {isDraw ? 'BERABERLİK!' : `${winnerName} KAZANDI!`}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3 text-left">
            <div className="p-4 rounded-xl bg-[#041842] border border-white/15">
              <div className="text-xs text-blue-200 truncate">{state.config.player1Name}</div>
              <div className="font-score text-3xl font-extrabold text-white mt-1">
                {p1Stats.score}
              </div>
              <div className="text-xs font-tabular text-blue-200 mt-2">
                ORT: {p1Stats.averageFormatted} · HR: {p1Stats.hr1}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#041842] border border-amber-400/30">
              <div className="text-xs text-amber-200 truncate">{state.config.player2Name}</div>
              <div className="font-score text-3xl font-extrabold text-[#ffd000] mt-1">
                {p2Stats.score}
              </div>
              <div className="text-xs font-tabular text-amber-200/90 mt-2">
                ORT: {p2Stats.averageFormatted} · HR: {p2Stats.hr1}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={onUndoLast}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <Undo2 className="w-4 h-4" />
              <span>Son Sayıyı Geri Al</span>
            </button>
            <button
              type="button"
              onClick={onContinueEndless}
              className="px-4 py-2.5 rounded-lg text-sm font-semibold bg-white/15 hover:bg-white/25 text-white transition-colors"
            >
              Limitsiz Devam Et
            </button>
            <button
              type="button"
              onClick={onRematch}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Tekrar Oyna</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
