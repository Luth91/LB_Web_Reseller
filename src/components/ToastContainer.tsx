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
        const bgBadge =
          toast.type === 'success'
            ? 'bg-[#84CC16]'
            : toast.type === 'error'
              ? 'bg-[#FB7185]'
              : 'bg-[#38BDF8]';

        return (
          <div
            key={toast.id}
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-white border-2 border-slate-900 shadow-[4px_4px_0px_#0f172a] text-slate-900 animate-in fade-in slide-in-from-bottom-2 duration-200"
          >
            <div
              className={`w-8 h-8 rounded-xl border-2 border-slate-900 flex items-center justify-center shrink-0 ${bgBadge}`}
            >
              {toast.type === 'success' && <CheckCircle2 size={16} className="text-slate-900" />}
              {toast.type === 'error' && <AlertCircle size={16} className="text-slate-900" />}
              {toast.type === 'info' && <Info size={16} className="text-slate-900" />}
            </div>
            <p className="text-xs font-bold leading-snug flex-1">{toast.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              aria-label="Tutup notifikasi"
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
