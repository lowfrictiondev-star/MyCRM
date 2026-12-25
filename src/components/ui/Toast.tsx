import { createContext, useCallback, useContext, useState, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, AlertCircle, Info, X, AlertTriangle } from 'lucide-react';

type ToastTone = 'success' | 'error' | 'info' | 'warning';

interface Toast {
  id: string;
  tone: ToastTone;
  message: string;
}

interface ToastContextValue {
  toast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

const toneConfig: Record<ToastTone, { icon: typeof CheckCircle2; className: string }> = {
  success: { icon: CheckCircle2, className: 'text-success-600' },
  error: { icon: AlertCircle, className: 'text-error-600' },
  info: { icon: Info, className: 'text-primary-600' },
  warning: { icon: AlertTriangle, className: 'text-warning-600' },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const remove = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback((message: string, tone: ToastTone = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, tone, message }]);
    setTimeout(() => remove(id), 4000);
  }, [remove]);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {createPortal(
        <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2.5 w-full max-w-sm pointer-events-none">
          {toasts.map((t) => {
            const cfg = toneConfig[t.tone];
            const Icon = cfg.icon;
            return (
              <div
                key={t.id}
                className="pointer-events-auto flex items-start gap-3 bg-white rounded-xl shadow-lift border border-ink-200 px-4 py-3 animate-slide-in"
              >
                <Icon size={18} className={`shrink-0 mt-0.5 ${cfg.className}`} />
                <p className="text-sm text-ink-700 font-medium flex-1">{t.message}</p>
                <button
                  onClick={() => remove(t.id)}
                  className="shrink-0 text-ink-400 hover:text-ink-600 transition-colors"
                >
                  <X size={15} />
                </button>
              </div>
            );
          })}
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  );
}

export function useToastAutoDismiss() {
  const { toast } = useToast();
  return toast;
}
