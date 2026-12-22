import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, FileText, Route as RouteIcon } from 'lucide-react';
import RowDelete from '../ui/RowDelete';
import { NEUTRAL } from '../../lib/colors';
import { formatSpan, plural } from '../../lib/format';
import { dayLabel, localDateKey, stopInWindow } from '../../lib/parkingGroups';
import { formatKm, routeKm } from '../../lib/trackSummary';

const shortDay = (day) =>
  new Date(day + 'T12:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });

// Qué parte de la ruta se está viendo, en palabras
function viewLabel(view) {
  if (!view) return null;
  if (view.day) return `Ruta del ${dayLabel(view.day).toLowerCase()}`;
  if (view.from && view.to) return view.from === view.to ? `Ruta del ${dayLabel(view.from).toLowerCase()}` : `Ruta del ${shortDay(view.from)} al ${shortDay(view.to)}`;
  if (view.from) return `Ruta desde el ${shortDay(view.from)}`;
  if (view.to) return `Ruta hasta el ${shortDay(view.to)}`;
  return null;
}

// Por qué no hay recorridos que mostrar: la unidad abierta no tiene, o no en esos días
function emptyMessage(view) {
  const inDays = view?.from || view?.to;
  if (view?.unitId) return inDays ? `${view.unitId} no tiene recorridos en esos días` : `${view.unitId} no tiene recorridos importados`;
  return 'Sin recorridos en esos días';
}

// Selector de qué recorridos GPS se trazan en el mapa
// `onDelete` es opcional (el mapa compartido es de solo lectura); `stopsTo`: a dónde lleva "Tabla de paradas".
// `parkings`: todos los estacionamientos, para contar las paradas de cada recorrido.
// `onShowRoute`: marca los recorridos que se ven y lleva al mapa, en un toque.
// `reportTo`: el reporte con mapa de las unidades marcadas y las fechas que se ven (opcional).
export default function TracksPanel({ tracks, parkings, view, onGroupByDate, selectedCount, isSelected, unitColors, onToggle, onSetAll, onDelete, onShowRoute, reportTo, stopsTo = '/recorridos' }) {
  // En móvil arranca cerrado para dejar espacio a la lista de registros
  const [open, setOpen] = useState(() => !window.matchMedia('(max-width: 820px)').matches);
  const label = viewLabel(view);
  const multiDay = !label && tracks.some((t) => localDateKey(t.start) !== localDateKey(t.end));
  // "6 paradas · 9.8 km" de la parte del recorrido que se ve
  const stats = useMemo(() => {
    const stops = new Map();
    for (const p of parkings) {
      if (p.track_id && stopInWindow(p, view)) stops.set(p.track_id, (stops.get(p.track_id) ?? 0) + 1);
    }
    return new Map(tracks.map((t) => [t.id, { stops: stops.get(t.id) ?? 0, km: routeKm(t.points) }]));
  }, [tracks, parkings, view]);

  return (
    <div className="sidebar-section">
      <div className="row-between">
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="row" style={{ flex: 1, minHeight: 24, borderRadius: 4 }}>
          <span className="section-label">Recorridos</span>
          <span className="badge">{selectedCount}/{tracks.length}</span>
          <ChevronDown size={14} color="var(--ink-3)" style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform 0.15s' }} />
        </button>
        {/* Panel cerrado y nada marcado (así arranca en el teléfono): un toque marca y lleva al mapa */}
        {onShowRoute && !open && tracks.length > 0 && selectedCount === 0 && (
          <button onClick={onShowRoute} className="btn btn-primary show-route-btn">
            <RouteIcon size={14} aria-hidden="true" /> Ver ruta
          </button>
        )}
        {open && tracks.length > 0 && (
          <div className="row" style={{ gap: 2 }}>
            <button onClick={() => onSetAll(true)} className="link-btn">Todos</button>
            <button onClick={() => onSetAll(false)} className="link-btn">Ninguno</button>
          </div>
        )}
      </div>

      {open && (
        <div className="track-list">
          {label && <p className="track-view" role="status">{label}</p>}
          {multiDay && (
            <p className="small muted">
              Para ver un solo día, ábrelo en la lista
              {onGroupByDate ? <> (<button onClick={onGroupByDate} className="link-btn link-inline">agrupar por fecha</button>)</> : null}
              {' '}o elige fechas arriba.
            </p>
          )}
          {tracks.length === 0 && <p className="small muted">{emptyMessage(view)}</p>}
          {tracks.map((t) => (
            <div key={t.id} className="track-row">
              <label>
                <input type="checkbox" checked={isSelected(t.id)} onChange={() => onToggle(t.id)} />
                <span className="dot dot-sm" style={{ background: unitColors[t.unit_id] || NEUTRAL }} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ fontWeight: 600 }}>{t.unit_id}</span>
                  {t.unit_name && <span className="muted"> · {t.unit_name}</span>}
                  <span className="muted truncate" style={{ display: 'block' }}>
                    {formatSpan(t.start, t.end)}
                  </span>
                  <span className="muted truncate" style={{ display: 'block' }}>
                    {stats.get(t.id).stops} {plural(stats.get(t.id).stops, 'parada')} · {formatKm(stats.get(t.id).km)}
                  </span>
                </span>
              </label>
              {onDelete && (
              <RowDelete onDelete={() => onDelete(t)} label={`Eliminar recorrido de ${t.unit_id}`} title="Eliminar recorrido" />
              )}
            </div>
          ))}
        </div>
      )}
      {open && tracks.length > 0 && (
        // Llevan a otras páginas: van aparte de los controles de la lista
        <div className="track-links">
          {reportTo && (
            <Link to={reportTo} className="btn btn-secondary track-report-btn">
              <FileText size={14} aria-hidden="true" /> Armar reporte
            </Link>
          )}
          <Link to={stopsTo} className="link-btn track-table-link">
            Tabla de paradas <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
}
