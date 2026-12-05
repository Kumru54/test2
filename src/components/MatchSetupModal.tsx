import React, { useState } from 'react';
import { X, RotateCcw, Play, ArrowLeftRight, ShieldCheck } from 'lucide-react';
import { MatchConfig, PlayerId } from '../types/scoreboard';

interface MatchSetupModalProps {
  tableId: string;
  config: MatchConfig;
  onClose: () => void;
  onChangeTableId: (newTableId: string) => void;
  onApplySettingsOnly: (newConfig: MatchConfig) => void;
  onStartNewMatch: (newConfig: MatchConfig) => void;
  onLoadShowcase: () => void;
  onOpenAdmin: () => void;
}

export const MatchSetupModal: React.FC<MatchSetupModalProps> = ({
  tableId,
  config,
  onClose,
  onChangeTableId,
  onApplySettingsOnly,
  onStartNewMatch,
  onLoadShowcase,
  onOpenAdmin,
}) => {
  const [draftTableId, setDraftTableId] = useState(tableId);
  const [draft, setDraft] = useState<MatchConfig>({ ...config });
  const [customTarget, setCustomTarget] = useState<string>(
    config.targetScore ? String(config.targetScore) : '40'
  );

  const handleSwapPlayers = () => {
    setDraft((prev) => ({
      ...prev,
      player1Name: prev.player2Name,
      player2Name: prev.player1Name,
    }));
  };

  const handleTargetPreset = (val: number | null) => {
    setDraft((prev) => ({ ...prev, targetScore: val }));
    if (val !== null) setCustomTarget(String(val));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-modal-title"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#072663] border border-white/25 shadow-2xl overflow-hidden text-white">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/15 bg-[#051d4d]">
          <h2 id="setup-modal-title" className="font-display text-lg font-bold tracking-wide">
            Maç Ayarları ve Yeni Maç
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Table Code for Remote Sync */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
            <div>
              <span className="text-sm font-semibold text-blue-100">
                Masa Kodu (Uzaktan Eşitleme)
              </span>
              <p className="text-xs text-blue-200/80">
                Yönetim panelinden bu masa koduna gönderilen isimler ekrana otomatik yansır.
              </p>
            </div>
            <input
              type="text"
              maxLength={24}
              value={draftTableId}
              onChange={(e) => setDraftTableId(e.target.value.toUpperCase())}
              className="w-36 px-3 py-2 rounded-lg bg-[#041842] border border-cyan-400/40 text-cyan-200 font-display font-bold uppercase tracking-wider text-sm focus:outline-none focus:border-cyan-300"
              placeholder="MASA-1"
            />
          </div>

          {/* Players */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-blue-100">Oyuncular</span>
              <button
                type="button"
                onClick={handleSwapPlayers}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Yer Değiştir</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-blue-200 mb-1.5">
                  1. Oyuncu (Beyaz Top)
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={draft.player1Name}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      player1Name: e.target.value.toUpperCase(),
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#041842] border border-white/25 text-white font-semibold uppercase tracking-wide focus:outline-none focus:border-white"
                  placeholder="OYUNCU 1"
                />
              </div>
              <div>
                <label className="block text-xs text-amber-200 mb-1.5">
                  2. Oyuncu (Sarı Top)
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={draft.player2Name}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      player2Name: e.target.value.toUpperCase(),
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#041842] border border-amber-400/40 text-amber-300 font-semibold uppercase tracking-wide focus:outline-none focus:border-amber-300"
                  placeholder="OYUNCU 2"
                />
              </div>
            </div>
          </div>

          {/* Starter & Target Score */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-white/10">
            <div>
              <label className="block text-sm font-semibold text-blue-100 mb-2">
                Hedef Sayı (Bitiş)
              </label>
              <div className="flex flex-wrap gap-2">
                {[30, 40, 50].map((pts) => (
                  <button
                    key={pts}
                    type="button"
                    onClick={() => handleTargetPreset(pts)}
                    className={`px-3.5 py-2 rounded-lg text-sm font-bold transition-colors ${
                      draft.targetScore === pts
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-[#041842] text-white/85 border border-white/20 hover:bg-white/10'
                    }`}
                  >
                    {pts}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleTargetPreset(null)}
                  className={`px-3.5 py-2 rounded-lg text-sm font-bold transition-colors ${
                    draft.targetScore === null
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-[#041842] text-white/85 border border-white/20 hover:bg-white/10'
                  }`}
                >
                  Limitsiz
                </button>
              </div>
              {draft.targetScore !== null && (
                <div className="mt-2.5 flex items-center gap-2">
                  <span className="text-xs text-blue-200">Özel hedef:</span>
                  <input
                    type="number"
                    min={5}
                    max={200}
                    value={customTarget}
                    onChange={(e) => {
                      setCustomTarget(e.target.value);
                      const num = parseInt(e.target.value, 10);
                      if (!Number.isNaN(num) && num >= 5) {
                        setDraft((prev) => ({ ...prev, targetScore: num }));
                      }
                    }}
                    className="w-20 px-2.5 py-1.5 rounded-lg bg-[#041842] border border-white/20 text-sm font-tabular text-white focus:outline-none focus:border-white"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-blue-100 mb-2">
                Başlayan Oyuncu (Yeni Maç İçin)
              </label>
              <div className="grid grid-cols-2 gap-2">
                {([1, 2] as PlayerId[]).map((pid) => (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, starter: pid }))}
                    className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors truncate ${
                      draft.starter === pid
                        ? pid === 1
                          ? 'bg-white text-slate-950'
                          : 'bg-amber-400 text-slate-950'
                        : 'bg-[#041842] text-white/80 border border-white/20 hover:bg-white/10'
                    }`}
                  >
                    {pid === 1 ? 'Beyaz Top (1)' : 'Sarı Top (2)'}
                  </button>
                ))}
              </div>
              <label className="mt-3 flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={draft.equalizingInning}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      equalizingInning: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 rounded accent-amber-400"
                />
                <span className="text-xs text-blue-100">
                  Eşitleme ıstakası kuralı aktif (UMB)
                </span>
              </label>
            </div>
          </div>

          {/* Club Branding & Shot Clock */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-white/10">
            <div>
              <label className="block text-sm font-semibold text-blue-100 mb-2">
                Salon / Masa Başlığı
              </label>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  maxLength={12}
                  value={draft.clubPrefix}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      clubPrefix: e.target.value.toUpperCase(),
                    }))
                  }
                  className="px-2.5 py-2 rounded-lg bg-[#041842] border border-white/20 text-xs font-bold text-white uppercase focus:outline-none focus:border-white"
                  placeholder="STUDIO"
                />
                <input
                  type="text"
                  maxLength={6}
                  value={draft.clubNumber}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      clubNumber: e.target.value.toUpperCase(),
                    }))
                  }
                  className="px-2.5 py-2 rounded-lg bg-[#041842] border border-white/20 text-xs font-bold text-white uppercase focus:outline-none focus:border-white"
                  placeholder="54"
                />
                <input
                  type="text"
                  maxLength={14}
                  value={draft.clubSuffix}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      clubSuffix: e.target.value.toUpperCase(),
                    }))
                  }
                  className="px-2.5 py-2 rounded-lg bg-[#041842] border border-white/20 text-xs font-bold text-white uppercase focus:outline-none focus:border-white"
                  placeholder="BİLARDO"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-blue-100 mb-2">
                Atış Süresi (Shot Clock)
              </label>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={draft.shotClockEnabled}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        shotClockEnabled: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 rounded accent-cyan-400"
                  />
                  <span className="text-xs text-blue-100">Kronometreyi Göster</span>
                </label>
                {draft.shotClockEnabled && (
                  <select
                    value={draft.shotClockSeconds}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        shotClockSeconds: Number(e.target.value),
                      }))
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-[#041842] border border-white/20 text-xs font-semibold text-white focus:outline-none"
                  >
                    <option value={30}>30 sn</option>
                    <option value={40}>40 sn</option>
                    <option value={45}>45 sn</option>
                    <option value={60}>60 sn</option>
                  </select>
                )}
              </div>
              <div className="mt-2.5 flex items-center gap-3 text-xs text-blue-200">
                <span>Ortalama Ayracı:</span>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, decimalSeparator: ',' }))
                  }
                  className={`px-2.5 py-1 rounded ${
                    draft.decimalSeparator === ','
                      ? 'bg-white/25 text-white font-bold'
                      : 'bg-[#041842] text-white/70'
                  }`}
                >
                  0,577 (Virgül)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, decimalSeparator: '.' }))
                  }
                  className={`px-2.5 py-1 rounded ${
                    draft.decimalSeparator === '.'
                      ? 'bg-white/25 text-white font-bold'
                      : 'bg-[#041842] text-white/70'
                  }`}
                >
                  0.577 (Nokta)
                </button>
              </div>
            </div>
          </div>
          {/* Remote Control Function Map */}
          <div className="pt-3 border-t border-white/10">
            <span className="block text-xs font-semibold text-blue-200 mb-2">
              Kumanda / Klavye Tuş Fonksiyonları
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] text-blue-100/90">
              <div className="px-2.5 py-1.5 rounded bg-[#041842] border border-white/10">
                <span className="font-bold text-white">+ / V+:</span> Sayı +1
              </div>
              <div className="px-2.5 py-1.5 rounded bg-[#041842] border border-white/10">
                <span className="font-bold text-white">- / V-:</span> Sayı -1
              </div>
              <div className="px-2.5 py-1.5 rounded bg-[#041842] border border-white/10">
                <span className="font-bold text-white">OK / Enter:</span> Sıra Geç
              </div>
              <div className="px-2.5 py-1.5 rounded bg-[#041842] border border-white/10">
                <span className="font-bold text-white">▲ Yukarı:</span> Sayaç Göster/Gizle
              </div>
              <div className="px-2.5 py-1.5 rounded bg-[#041842] border border-white/10">
                <span className="font-bold text-white">▼ Aşağı:</span> Bir El Geri Al
              </div>
              <div className="px-2.5 py-1.5 rounded bg-[#041842] border border-white/10">
                <span className="font-bold text-white">Home:</span> Maç Ayarları
              </div>
              <div className="px-2.5 py-1.5 rounded bg-[#041842] border border-white/10">
                <span className="font-bold text-white">1:</span> Time Out Hakkı Ver
              </div>
              <div className="px-2.5 py-1.5 rounded bg-[#041842] border border-white/10">
                <span className="font-bold text-white">2:</span> Time Out Geri Al
              </div>
              <div className="px-2.5 py-1.5 rounded bg-[#041842] border border-white/10">
                <span className="font-bold text-white">B:</span> Sayaç Başlat/Durdur
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-white/15 bg-[#051d4d]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onLoadShowcase();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-blue-200 hover:text-white hover:bg-white/10 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Örnek Skor</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAdmin();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/35 text-amber-200 transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Yönetim</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (draftTableId.trim() && draftTableId.trim().toUpperCase() !== tableId) {
                  onChangeTableId(draftTableId.trim().toUpperCase());
                }
                onApplySettingsOnly(draft);
                onClose();
              }}
              className="px-4 py-2.5 rounded-lg text-sm font-semibold bg-white/15 hover:bg-white/25 text-white transition-colors whitespace-nowrap"
            >
              Ayarları Güncelle
            </button>
            <button
              type="button"
              onClick={() => {
                if (draftTableId.trim() && draftTableId.trim().toUpperCase() !== tableId) {
                  onChangeTableId(draftTableId.trim().toUpperCase());
                }
                onStartNewMatch(draft);
                onClose();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 transition-colors whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Yeni Maç Başlat (0-0)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
