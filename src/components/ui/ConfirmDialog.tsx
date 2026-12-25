import { createContext, useCallback, useContext, useState, ReactNode } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { AlertTriangle } from 'lucide-react';

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
}

type ConfirmHandler = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmHandler | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [resolver, setResolver] = useState<((value: boolean) => void) | null>(null);

  const confirm = useCallback<ConfirmHandler>((opts) => {
    setOptions(opts);
    return new Promise<boolean>((resolve) => {
      setResolver(() => resolve);
    });
  }, []);

  const handleClose = (result: boolean) => {
    if (resolver) resolver(result);
    setOptions(null);
    setResolver(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal
        open={!!options}
        onClose={() => handleClose(false)}
        title={options?.title || ''}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => handleClose(false)}>
              {options?.cancelLabel || 'Cancel'}
            </Button>
            <Button
              variant={options?.tone === 'danger' ? 'danger' : 'primary'}
              onClick={() => handleClose(true)}
            >
              {options?.confirmLabel || 'Confirm'}
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-error-50 text-error-500 shrink-0">
            <AlertTriangle size={20} />
          </div>
          <p className="text-sm text-ink-600 pt-0.5">{options?.message}</p>
        </div>
      </Modal>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used within ConfirmProvider');
  return ctx;
}
