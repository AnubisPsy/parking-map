import { useState } from 'react';
import { useCreateShareLink } from '../api/queries';
import { CheckCircle2, Copy, Check, ExternalLink } from 'lucide-react';
import { copyToClipboard } from '../lib/clipboard';
import { formatDateTime, formatDay as shortDate, plural } from '../lib/format';
import { GROUP_OPTIONS } from '../lib/parkingGroups';
import { shareUrl } from '../lib/shareUrl';
import Modal from './ui/Modal';
import ShareDuration, { DEFAULT_SHARE_MINUTES } from './ui/ShareDuration';
import { ErrorNotice } from './ui/States';
import SendLinkButton from './ui/SendLinkButton';



function datesText(from, to) {
  if (from && to) return from === to ? shortDate(from) : `Del ${shortDate(from)} al ${shortDate(to)}`;
  if (from) return `Desde el ${shortDate(from)}`;
  if (to) return `Hasta el ${shortDate(to)}`;
  return 'Todas';
}

// El enlace comparte exactamente lo que se ve en el mapa: agrupación, grupo abierto,
// fechas y recorridos marcados. `view` lo describe (lo arma la página del mapa).
export default function ShareLinkModal({ view, onClose }) {
  const [mins, setMins] = useState(DEFAULT_SHARE_MINUTES);
  const [result, setResult] = useState(null);
  const createLink = useCreateShareLink();
  const loading = createLink.isPending;
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  const groupLabel = GROUP_OPTIONS.find((g) => g.id === view.groupBy)?.label ?? 'Unidad';
  const hidden = view.hiddenTracks;
  const summary = [
    ['Agrupado por', groupLabel],
    view.openLabel && ['Grupo abierto', view.openLabel],
    ['Fechas', datesText(view.from, view.to)],
    ['Registros', `${view.recordCount} ${plural(view.recordCount, 'registro')}`],
    hidden.length > 0 && ['Sin incluir', `${hidden.length} ${plural(hidden.length, 'recorrido')} desmarcado${hidden.length === 1 ? '' : 's'} (${[...new Set(hidden.map((t) => t.unit_id))].join(', ')})`],
  ].filter(Boolean);

  async function generate() {
    setError('');
    try {
      const data = await createLink.mutateAsync({
        // Con una unidad abierta solo se comparte esa; si no, todas
        unit_ids: view.unitId ? [view.unitId] : null,
        exclude_track_ids: hidden.map((t) => t.id),
        expires_in_minutes: mins,
        // Se guarda con el enlace para que "Mis enlaces" lo copie y lo describa igual
        view: {
          groupBy: view.groupBy,
          ...(view.from && { from: view.from }),
          ...(view.to && { to: view.to }),
          ...(view.openKey !== 'all' && { open: view.openKey }),
          summary: [groupLabel, view.openLabel, view.from || view.to ? datesText(view.from, view.to) : null]
            .filter(Boolean).join(' · ').slice(0, 300),
        },
      });
      setResult({ url: shareUrl(data), expires_at: data.expires_at });
    } catch (err) {
      setError(err);
    }
  }

  function copy() {
    copyToClipboard(result.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (result) {
    return (
      <Modal
        title="Enlace listo"
        onClose={onClose}
        footer={(
          <>
            <button onClick={() => window.open(result.url, '_blank')} className="btn btn-secondary">
              <ExternalLink size={14} /> Abrir mapa
            </button>
            <SendLinkButton url={result.url} title="Mapa de estacionamientos" />
            <button onClick={copy} className="btn btn-primary" data-autofocus>
              {copied ? <><Check size={14} /> Copiado</> : <><Copy size={14} /> Copiar enlace</>}
            </button>
          </>
        )}
      >
        <div className="stack" style={{ gap: 10 }}>
          <p className="status status-active"><CheckCircle2 size={15} /> Expira el {formatDateTime(result.expires_at)}</p>
          <p className="url-box" style={{ overflowWrap: 'anywhere' }}>{result.url}</p>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      title="Compartir mapa"
      description="Crea un enlace de solo lectura con lo que ves ahora en el mapa. Para compartir otra cosa, cambia la agrupación, las fechas o los recorridos antes de abrir esta ventana."
      onClose={onClose}
      footer={(
        <>
          <button onClick={onClose} className="btn btn-secondary">Cancelar</button>
          <button onClick={generate} disabled={loading || view.recordCount === 0} className="btn btn-primary">
            {loading ? 'Generando…' : 'Generar enlace'}
          </button>
        </>
      )}
    >
      <div className="stack">
        <div className="field">
          <span className="field-label">Se compartirá</span>
          <dl className="share-summary">
            {summary.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {view.recordCount === 0 && <p className="field-hint">No hay registros visibles para compartir.</p>}
        </div>

        <ShareDuration value={mins} onChange={setMins} />

        <ErrorNotice error={error} fallback="No se pudo crear el enlace. Intenta de nuevo." />
      </div>
    </Modal>
  );
}
