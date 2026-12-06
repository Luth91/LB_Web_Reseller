import React from 'react';
import {AlertCircle, CheckCircle2, Info, X} from 'lucide-react';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({toasts, onDismiss}) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)]"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const iconStyle =
          toast.type === 'success'
            ? 'bg-emerald-50 text-emerald-600'
            : toast.type === 'error'
              ? 'bg-rose-50 text-rose-600'
              : 'bg-sky-50 text-sky-600';

        return (
          <div
            key={toast.id}
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200/80 shadow-lg text-slate-900"
          >
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${iconStyle}`}
            >
              {toast.type === 'success' && <CheckCircle2 size={17} />}
              {toast.type === 'error' && <AlertCircle size={17} />}
              {toast.type === 'info' && <Info size={17} />}
            </div>
            <p className="text-xs font-semibold text-slate-700 leading-snug flex-1">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              aria-label="Tutup notifikasi"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
