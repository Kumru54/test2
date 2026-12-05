import React, { useEffect, useRef } from 'react';
import { RotateCcw, X } from 'lucide-react';

interface ResetConfirmModalProps {
  onConfirm: () => void;
  onCancel: () => void;
}

export const ResetConfirmModal: React.FC<ResetConfirmModalProps> = ({
  onConfirm,
  onCancel,
}) => {
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    confirmBtnRef.current?.focus();
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      cancelBtnRef.current?.focus();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      confirmBtnRef.current?.focus();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-modal-title"
      onKeyDown={handleKeyDown}
    >
      <div className="w-full max-w-md rounded-2xl bg-[#072663] border border-white/25 shadow-2xl overflow-hidden text-white">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/15 bg-[#051d4d]">
          <div className="flex items-center gap-2.5">
            <RotateCcw className="w-5 h-5 text-amber-300" />
            <h2 id="reset-modal-title" className="font-display text-lg font-bold">
              Maçı Sıfırla
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-2 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-base font-medium text-white">
            Mevcut maç sıfırlansın mı?
          </p>
          <p className="text-sm text-blue-200 leading-relaxed">
            Tüm skorlar ve ıstakalar sıfırlanacak, oyuncu isimleri otomatik olarak{' '}
            <span className="font-bold text-white">OYUNCU 1</span> ve{' '}
            <span className="font-bold text-amber-300">OYUNCU 2</span> şeklinde ayarlanacaktır.
          </p>
          <p className="text-xs text-blue-300/80">
            Uygulamadan çıkmak için Geri tuşuna 2 kez basın.
          </p>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              ref={cancelBtnRef}
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 rounded-lg text-sm font-semibold bg-white/15 hover:bg-white/25 text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Vazgeç
            </button>
            <button
              ref={confirmBtnRef}
              type="button"
              onClick={onConfirm}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Evet, Maçı Sıfırla</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
