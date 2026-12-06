import { AlertCircle, AlertTriangle, RefreshCw } from 'lucide-react';
import { explainError } from '../../lib/errors';

// El texto técnico de un error, plegado: útil para quien da soporte, sin estorbar
function ErrorDetails({ detail }) {
  if (!detail) return null;
  return (
    <details className="error-details">
      <summary>Detalles</summary>
      <code>{detail}</code>
    </details>
  );
}

// `error`: el error tal cual; se explica en palabras y el detalle técnico queda plegado
export function ErrorState({ error, onRetry, title = 'No se pudieron cargar los datos', style }) {
  const info = error ? explainError(error) : null;
  return (
    <div role="alert" style={{ textAlign: 'center', padding: '28px 20px', ...style }}>
      <AlertCircle size={28} color="var(--danger)" style={{ marginBottom: 8 }} />
      <p style={{ fontWeight: 600, marginBottom: 2 }}>{title}</p>
      {info && <p className="small muted" style={{ marginBottom: 14 }}>{info.message}</p>}
      {info?.detail && <div style={{ maxWidth: 420, margin: '0 auto 14px' }}><ErrorDetails detail={info.detail} /></div>}
      {onRetry && (
        <button onClick={onRetry} className="btn btn-secondary">
          <RefreshCw size={14} /> Reintentar
        </button>
      )}
    </div>
  );
}

// Aviso de error dentro de un formulario o diálogo. `fallback`: qué decir si el error
// no se explica solo (por ejemplo, "No se pudo leer el archivo.").
export function ErrorNotice({ error, fallback }) {
  if (!error) return null;
  const info = explainError(error, fallback);
  return (
    <div role="alert" className="notice notice-error">
      <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 1 }} aria-hidden="true" />
      <div style={{ minWidth: 0 }}>
        {info.message}
        <ErrorDetails detail={info.detail} />
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action, style }) {
  return (
    <div style={{ textAlign: 'center', padding: '40px 24px', ...style }}>
      {Icon && (
        <span style={{ display: 'inline-flex', padding: 12, marginBottom: 12, background: 'var(--surface-2)', borderRadius: '50%', color: 'var(--ink-2)' }}>
          <Icon size={22} />
        </span>
      )}
      <p style={{ fontWeight: 600, fontSize: 15, marginBottom: 2 }}>{title}</p>
      {description && <p className="muted" style={{ fontSize: 13 }}>{description}</p>}
      {action && <div style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>{action}</div>}
    </div>
  );
}

// Mensaje a pantalla completa para rutas que no tienen nada más que mostrar
// `header`: el encabezado de la página, para que el mensaje no deje a nadie sin salida
export function FullPageMessage({ header, children }) {
  return (
    <div className="page">
      {header}
      <main className="message-page">{children}</main>
    </div>
  );
}
