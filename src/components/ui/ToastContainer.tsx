import React from 'react';
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[60] flex w-88 flex-col gap-2.5">
      {toasts.map((t) => {
        const iconMap = {
          success: <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />,
          error: <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />,
          warning: <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />,
          info: <Info className="h-4 w-4 text-[#16324A] shrink-0 mt-0.5" />,
        };
        const borderMap = {
          success: 'border-l-emerald-600',
          error: 'border-l-red-600',
          warning: 'border-l-amber-600',
          info: 'border-l-[#0F2537]',
        };

        return (
          <div
            key={t.id}
            className={`flex items-start gap-3 rounded-md border border-slate-200 border-l-4 bg-white px-4 py-3 shadow-lg animate-slide-up ${borderMap[t.type]}`}
          >
            {iconMap[t.type]}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900">{t.title}</p>
              {t.description && (
                <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">{t.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-slate-400 hover:text-slate-600"
              aria-label="Dispensar aviso"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
