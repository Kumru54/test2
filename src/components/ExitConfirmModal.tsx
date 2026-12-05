import React, { useEffect, useRef } from 'react';
import { LogOut, X } from 'lucide-react';

interface ExitConfirmModalProps {
  onConfirmExit: () => void;
  onCancel: () => void;
}

export const ExitConfirmModal: React.FC<ExitConfirmModalProps> = ({
  onConfirmExit,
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
      aria-labelledby="exit-modal-title"
      onKeyDown={handleKeyDown}
    >
      <div className="w-full max-w-md rounded-2xl bg-[#072663] border border-white/25 shadow-2xl overflow-hidden text-white">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/15 bg-[#051d4d]">
          <div className="flex items-center gap-2.5">
            <LogOut className="w-5 h-5 text-rose-300" />
            <h2 id="exit-modal-title" className="font-display text-lg font-bold">
              Uygulamadan Çık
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

        <div className="p-6 space-y-5">
          <p className="text-base font-medium text-white">
            Uygulama kapansın mı?
          </p>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              ref={cancelBtnRef}
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 rounded-lg text-sm font-semibold bg-white/15 hover:bg-white/25 text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Hayır, Kal
            </button>
            <button
              ref={confirmBtnRef}
              type="button"
              onClick={onConfirmExit}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <LogOut className="w-4 h-4" />
              <span>Evet, Kapat</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
