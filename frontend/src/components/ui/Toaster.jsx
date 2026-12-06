import { useSyncExternalStore } from 'react';
import { AlertCircle, Check, X } from 'lucide-react';
import { dismissToast, getToasts, subscribeToasts } from '../../lib/toast';

export default function Toaster() {
  const toasts = useSyncExternalStore(subscribeToasts, getToasts);

  return (
    <div className="toaster">
      {toasts.map((t) => (
        // Un error se anuncia de inmediato; una confirmación con "Deshacer", sin interrumpir
        <div key={t.id} className="toast" role={t.action ? 'status' : 'alert'}>
          {t.action
            ? <Check size={16} style={{ flexShrink: 0 }} aria-hidden="true" />
            : <AlertCircle size={16} style={{ flexShrink: 0 }} aria-hidden="true" />}
          <span style={{ flex: 1 }}>{t.message}</span>
          {t.action && (
            <button onClick={t.action.onClick} className="toast-action">{t.action.label}</button>
          )}
          <button onClick={() => (t.onDismiss ? t.onDismiss() : dismissToast(t.id))} className="icon-btn" aria-label="Cerrar aviso">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
