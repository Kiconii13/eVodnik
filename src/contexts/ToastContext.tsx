import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { HiCheckCircle, HiExclamationCircle, HiInformationCircle, HiX } from 'react-icons/hi';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary' | 'amber';
}

interface ToastContextValue {
  toast: {
    success: (message: string) => void;
    error: (message: string) => void;
    info: (message: string) => void;
    warning: (message: string) => void;
  };
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);
  const idCounter = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback((message: string, type: ToastType) => {
    const id = ++idCounter.current;
    setToasts((prev) => [...prev.slice(-4), { id, message, type }]);
    window.setTimeout(() => dismiss(id), 3800);
  }, [dismiss]);

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({ ...options, resolve });
    });
  }, []);

  const handleConfirmClose = (result: boolean) => {
    if (confirmState) {
      confirmState.resolve(result);
      setConfirmState(null);
    }
  };

  const toast = {
    success: (m: string) => push(m, 'success'),
    error: (m: string) => push(m, 'error'),
    info: (m: string) => push(m, 'info'),
    warning: (m: string) => push(m, 'warning'),
  };

  return (
    <ToastContext.Provider value={{ toast, confirm }}>
      {children}

      {/* Toast Container */}
      <div
        aria-live="polite"
        className="no-print fixed bottom-4 right-4 z-[90] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      >
        {toasts.map((t) => {
          const styles: Record<ToastType, string> = {
            success: 'border-[var(--forest-500)] bg-[var(--bg-surface)] text-[var(--text-primary)]',
            error: 'border-[#B43E32] bg-[var(--bg-surface)] text-[var(--text-primary)]',
            warning: 'border-[var(--amber-500)] bg-[var(--bg-surface)] text-[var(--text-primary)]',
            info: 'border-[var(--wood-500)] bg-[var(--bg-surface)] text-[var(--text-primary)]',
          };
          const iconColors: Record<ToastType, string> = {
            success: 'text-[var(--forest-600)]',
            error: 'text-[#B43E32]',
            warning: 'text-[var(--amber-600)]',
            info: 'text-[var(--wood-600)]',
          };
          const Icon =
            t.type === 'success'
              ? HiCheckCircle
              : t.type === 'error' || t.type === 'warning'
              ? HiExclamationCircle
              : HiInformationCircle;

          return (
            <div
              key={t.id}
              className={`animate-toast pointer-events-auto flex items-start gap-3 rounded-xl border border-l-4 p-3.5 shadow-[var(--shadow-popover)] ${styles[t.type]}`}
            >
              <Icon className={`w-5 h-5 flex-shrink-0 mt-0.5 ${iconColors[t.type]}`} />
              <p className="text-sm font-medium flex-1 leading-snug">{t.message}</p>
              <button
                onClick={() => dismiss(t.id)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5 rounded"
                aria-label="Zatvori obaveštenje"
              >
                <HiX className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Confirm Modal */}
      {confirmState && (
        <div
          className="no-print fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-modal-title"
          onClick={() => handleConfirmClose(false)}
        >
          <div
            className="card card-wood-top w-full max-w-md p-6 animate-fade-up shadow-[var(--shadow-popover)]"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="confirm-modal-title" className="font-display text-xl font-bold text-[var(--text-primary)] mb-2">
              {confirmState.title}
            </h3>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-6">
              {confirmState.message}
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => handleConfirmClose(false)}
                className="btn btn-secondary"
              >
                {confirmState.cancelLabel || 'Odustani'}
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => handleConfirmClose(true)}
                className={`btn ${
                  confirmState.variant === 'danger'
                    ? 'btn-danger'
                    : confirmState.variant === 'amber'
                    ? 'btn-amber'
                    : 'btn-primary'
                }`}
              >
                {confirmState.confirmLabel || 'Potvrdi'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast mora biti korišćen unutar ToastProvider-a');
  }
  return ctx;
}
