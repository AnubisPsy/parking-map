import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { ResponsiveContainer } from 'recharts';
import { useInView } from '../../hooks/useInView';
import { branchColor } from '../../lib/colors';
import AppHeader, { ShareNote } from '../ui/AppHeader';
import InfoTip from '../ui/InfoTip';
import '../../styles/memoria.css';

export const LOGO_SRC = '/brand/logo-madeyso.png';

// Apertura de todos los reportes: banda verde profundo con el logo de Madeyso, el título
// y las acciones. Sin `backTo` (ni `privateView`, para la lista de reportes) es una vista
// compartida: no enlaza a la parte privada.
export function ReportHeader({ title, subtitle, backTo, backLabel = 'Reportes', privateView = false, expiresAt, children }) {
  const shared = !backTo && !privateView;
  return (
    <>
      {/* En un enlace compartido la apertura ya lleva la marca: no hace falta la barra de la app */}
      {!shared && <AppHeader plainBrand />}
      <section className="memoria-opening" aria-label="Encabezado del reporte">
        <div className="memoria-opening-inner">
          <span className="memoria-plate"><img src={LOGO_SRC} alt="Madeyso Ferretería" width="753" height="256" /></span>
          <div className="memoria-heading">
            {backTo && (
              <Link to={backTo} className="memoria-back"><ArrowLeft size={14} aria-hidden="true" /> {backLabel}</Link>
            )}
            <h1 className="memoria-title">{title}</h1>
            {subtitle && <p className="memoria-subtitle">{subtitle}</p>}
          </div>
          <div className="memoria-actions">
            {shared && <ShareNote expiresAt={expiresAt} />}
            {children}
          </div>
        </div>
      </section>
    </>
  );
}

export function ReportTabs({ tabs, active, onChange }) {
  return (
    <nav className="tabs" aria-label="Secciones del reporte">
      {tabs.map((t) => (
        <button key={t.id} onClick={() => onChange(t.id)} aria-current={active === t.id ? 'page' : undefined}>
          {t.label}
        </button>
      ))}
    </nav>
  );
}

// La altura queda reservada desde el inicio: la gráfica se monta al acercarse a la
// pantalla, sin que la página salte.
export function ChartCard({ title, children, height = 260, level = 2 }) {
  const Heading = level === 3 ? 'h3' : 'h2';
  const [ref, inView] = useInView();
  return (
    <section ref={ref} className="card card-pad">
      <Heading className="card-title">{title}</Heading>
      <div style={{ height }}>
        {inView && (
          <ResponsiveContainer width="100%" height={height}>
            {children}
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}

// Categorías clasificadas de mayor a menor con su valor siempre visible. Cuando hay
// demasiadas se muestran las primeras y el resto queda indicado.
// `onSelect(row)` (opcional) vuelve cada fila un enlace, p. ej. a la tabla ya filtrada;
// `onMore` lleva a ver el resto.
export function RankCard({ title, rows, limit = 8, onSelect, onMore, level = 2 }) {
  const Heading = level === 3 ? 'h3' : 'h2';
  const shown = rows.slice(0, limit);
  const hidden = rows.length - shown.length;
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section className="card card-pad">
      <Heading className="card-title">{title}</Heading>
      {rows.length === 0 ? <p className="small muted">Sin datos</p> : (
        <ul className="bar-list">
          {shown.map((row) => {
            const body = (
              <>
                <div className="bar-row-head">
                  <span className="truncate" title={row.name}>{row.name}</span>
                  <span className="bar-row-value">{row.count}</span>
                </div>
                <div className="bar-track" aria-hidden="true">
                  <div className="bar-fill" style={{ width: `${(row.count / max) * 100}%` }} />
                </div>
              </>
            );
            return (
              <li key={row.name}>
                {onSelect
                  ? <button className="bar-row-btn" onClick={() => onSelect(row)} title={`Ver ${row.name} en la tabla`}>{body}</button>
                  : body}
              </li>
            );
          })}
        </ul>
      )}
      {hidden > 0 && (onMore
        ? <button className="link-btn" style={{ marginTop: 8 }} onClick={onMore}>Ver {hidden} más en la tabla →</button>
        : <p className="small muted" style={{ marginTop: 10 }}>y {hidden} más</p>)}
    </section>
  );
}

// Sección de la memoria: título con regla de capítulo y sus piezas debajo
export function ReportPart({ title, children }) {
  const id = `parte-${title.toLowerCase().replace(/[^a-záéíóúñ0-9]+/g, '-')}`;
  return (
    <section className="memoria-part" aria-labelledby={id}>
      <h2 id={id} className="memoria-section-title">{title}</h2>
      <div className="memoria-part-grid">{children}</div>
    </section>
  );
}

// Cambio frente al reporte anterior. Todas estas cifras son incidencias: subir es peor.
function StatDelta({ value, previous, against }) {
  const diff = value - previous;
  const trend = diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat';
  const text = diff === 0
    ? `Igual que ${against}`
    : `${Math.abs(diff)} ${diff > 0 ? 'más' : 'menos'} que ${against} (${previous})`;
  return (
    <p className="stat-delta" data-trend={trend}>
      <span aria-hidden="true">{trend === 'up' ? '▲' : trend === 'down' ? '▼' : '='}</span> {text}
    </p>
  );
}

// `hint`: definición del término, en un ícono de información junto a la etiqueta.
// `previous`: la misma cifra en el reporte anterior (`against` dice cuál), para compararla.
export function StatTile({ icon: Icon, label, value, text = false, hint, previous, against = 'la semana anterior' }) {
  return (
    <div className="card stat">
      <p className="stat-label">{Icon && <Icon size={14} />} {label}{hint && <InfoTip term={label}>{hint}</InfoTip>}</p>
      <p className={text ? 'stat-value-text' : 'stat-value'} style={text ? { fontWeight: 600 } : undefined}>{value}</p>
      {previous != null && <StatDelta value={value} previous={previous} against={against} />}
    </div>
  );
}

export function BranchBadge({ branch }) {
  if (!branch) return <span className="muted">—</span>;
  return (
    <span className="branch">
      <span className="dot dot-sm" style={{ background: branchColor(branch) }} />
      {branch}
    </span>
  );
}
