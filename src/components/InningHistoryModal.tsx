import React from 'react';
import { X } from 'lucide-react';
import { MatchState, PlayerStats } from '../types/scoreboard';

interface InningHistoryModalProps {
  state: MatchState;
  p1Stats: PlayerStats;
  p2Stats: PlayerStats;
  onClose: () => void;
}

export const InningHistoryModal: React.FC<InningHistoryModalProps> = ({
  state,
  p1Stats,
  p2Stats,
  onClose,
}) => {
  const totalInnings = state.currentInning;

  // Build cumulative rows
  let p1Cum = 0;
  let p2Cum = 0;
  const rows = Array.from({ length: totalInnings }, (_, i) => {
    const p1Pts = state.player1Innings[i] ?? 0;
    const p2Pts = state.player2Innings[i] ?? 0;
    p1Cum += p1Pts;
    p2Cum += p2Pts;
    return {
      inning: i + 1,
      p1Pts,
      p1Cum,
      p2Pts,
      p2Cum,
    };
  }).reverse();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-modal-title"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#072663] border border-white/25 shadow-2xl overflow-hidden text-white flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/15 bg-[#051d4d]">
          <div>
            <h2 id="history-modal-title" className="font-display text-lg font-bold tracking-wide">
              Tüm Istaka Geçmişi
            </h2>
            <p className="text-xs text-blue-200 mt-0.5">
              {state.config.player1Name} ({p1Stats.score}) · {state.config.player2Name} ({p2Stats.score}) · Toplam {totalInnings} Istaka
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary stats row */}
        <div className="grid grid-cols-2 divide-x divide-white/15 border-b border-white/15 bg-[#062055] text-sm">
          <div className="px-5 py-3 flex items-center justify-between">
            <span className="font-bold text-white truncate">{state.config.player1Name}</span>
            <span className="font-tabular text-xs text-blue-200">
              ORT: {p1Stats.averageFormatted} · HR: {p1Stats.hr1} / {p1Stats.hr2}
            </span>
          </div>
          <div className="px-5 py-3 flex items-center justify-between">
            <span className="font-bold text-amber-300 truncate">{state.config.player2Name}</span>
            <span className="font-tabular text-xs text-amber-200/90">
              ORT: {p2Stats.averageFormatted} · HR: {p2Stats.hr1} / {p2Stats.hr2}
            </span>
          </div>
        </div>

        <div className="overflow-y-auto flex-1">
          <table className="w-full text-sm font-tabular">
            <thead className="sticky top-0 bg-[#051d4d] text-xs text-blue-200 border-b border-white/15">
              <tr>
                <th className="py-2.5 px-4 text-left">Istaka</th>
                <th className="py-2.5 px-4 text-center">Beyaz Seri</th>
                <th className="py-2.5 px-4 text-center">Beyaz Toplam</th>
                <th className="py-2.5 px-4 text-center text-amber-300">Sarı Seri</th>
                <th className="py-2.5 px-4 text-center text-amber-300">Sarı Toplam</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {rows.map((row) => (
                <tr
                  key={row.inning}
                  className={
                    row.inning === state.currentInning
                      ? 'bg-white/10 font-semibold'
                      : 'hover:bg-white/5'
                  }
                >
                  <td className="py-2 px-4 text-cyan-300 font-bold">{row.inning}</td>
                  <td className="py-2 px-4 text-center text-white">
                    {row.p1Pts > 0 ? `+${row.p1Pts}` : '—'}
                  </td>
                  <td className="py-2 px-4 text-center text-white/90">{row.p1Cum}</td>
                  <td className="py-2 px-4 text-center text-amber-300">
                    {row.p2Pts > 0 ? `+${row.p2Pts}` : '—'}
                  </td>
                  <td className="py-2 px-4 text-center text-amber-200">{row.p2Cum}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
