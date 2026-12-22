import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, Flag, Loader2, Repeat, Route } from 'lucide-react';
import { useInView } from '../../hooks/useInView';
import { formatMinutes, plural } from '../../lib/format';
import { localDateKey } from '../../lib/parkingGroups';
import { renderRouteImage } from '../../lib/routeImage';
import {
  chapterAnchor, chapterSpan, chapterTitle, dayStrip, longestStop, reportTotals,
} from '../../lib/routeReport';
import { formatClock, formatKm, googleMapsUrl } from '../../lib/trackSummary';
import { tripStopsLabel, tripsHeadline, tripsReturnedLine } from '../../lib/trips';
import { explainError } from '../../lib/errors';
import { showToast } from '../../lib/toast';
import { ExcelButton } from '../tracks/TrackReport';
import { ReportHeader } from './parts';

// Reporte de recorridos con la marca Madeyso: un capítulo por recorrido con la lámina
// del mapa, las cifras y la tabla de paradas. Lo usan la página privada y el enlace
// compartido; `controls` (filtros) y `extraActions` (compartir) solo llegan en la privada.
export default function RouteReportView({ chapters, period, backTo, expiresAt, controls, extraActions, fileStem }) {
  const totals = reportTotals(chapters);
  const summaries = chapters.map((c) => c.summary);
  const subtitle = [
    period,
    `${totals.units} ${plural(totals.units, 'unidad', 'unidades')}`,
    `${totals.tracks} ${plural(totals.tracks, 'recorrido')}`,
    formatKm(totals.km),
  ].filter(Boolean).join(' · ');

  return (
    <div className="page memoria">
      <ReportHeader title="Reporte de recorridos" subtitle={chapters.length ? subtitle : period} backTo={backTo} expiresAt={expiresAt}>
        {extraActions}
        {chapters.length > 0 && (
          <>
            <ExcelButton summaries={summaries} fileName={`${fileStem}.xlsx`} icon={FileSpreadsheet}>Excel</ExcelButton>
            <PdfButton chapters={chapters} period={period} fileName={`${fileStem}.pdf`} />
          </>
        )}
      </ReportHeader>
      {controls}

      <main className="scroll-body" tabIndex={0}>
        <div className="memoria-doc">
          {chapters.length === 0 ? (
            <div className="memoria-empty">
              <Route size={32} aria-hidden="true" />
              <h2>Sin recorridos en este periodo</h2>
              <p>Prueba con otras fechas o con todas las unidades.</p>
            </div>
          ) : (
            <>
              {chapters.length > 1 && <Contents chapters={chapters} totals={totals} />}
              {chapters.map((c) => <Chapter key={c.summary.id} chapter={c} />)}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

function PdfButton({ chapters, period, fileName }) {
  const [busy, setBusy] = useState(false);
  async function handle() {
    setBusy(true);
    try {
      const { downloadRouteReportPdf } = await import('../../lib/routeReportPdf');
      await downloadRouteReportPdf({ chapters, period, fileName });
    } catch (err) {
      showToast(explainError(err, 'No se pudo generar el PDF. Intenta de nuevo.').message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <button className="btn btn-primary" onClick={handle} disabled={busy} aria-busy={busy || undefined}>
      {busy ? <Loader2 size={15} className="spin" /> : <Download size={15} />}
      {busy ? 'Preparando PDF…' : 'Descargar PDF'}
    </button>
  );
}

// Índice: una fila por recorrido que lleva a su capítulo, con los totales al pie
function Contents({ chapters, totals }) {
  const withTrips = chapters.some((c) => c.summary.trips);
  const tripsTotal = chapters.reduce((n, c) => n + (c.summary.trips?.trips.length || 0), 0);
  return (
    <section aria-labelledby="memoria-contents">
      <h2 id="memoria-contents" className="memoria-section-title">Unidades en este reporte</h2>
      <div style={{ overflowX: 'auto' }}>
        <table className="memoria-table memoria-contents-table">
          <thead>
            <tr>
              <th scope="col">Unidad</th>
              <th scope="col">Cuándo</th>
              <th scope="col" className="num">Recorrido</th>
              {withTrips && <th scope="col" className="num">Viajes</th>}
              <th scope="col" className="num">Paradas</th>
              <th scope="col" className="num">Detenido</th>
            </tr>
          </thead>
          <tbody>
            {chapters.map(({ summary: s }) => (
              <tr key={s.id}>
                <td className="memoria-contents-unit"><a href={`#${chapterAnchor(s)}`}>{chapterTitle(s)}</a></td>
                <td className="memoria-contents-when">{chapterSpan(s)}</td>
                <td className="num" data-label="Recorrido">{formatKm(s.distanceKm)}</td>
                {withTrips && <td className="num" data-label="Viajes">{s.trips?.trips.length || '—'}</td>}
                <td className="num" data-label="Paradas">{s.stops.length}</td>
                <td className="num" data-label="Detenido">{formatMinutes(s.parkedMinutes)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2} className="memoria-contents-unit">Total</td>
              <td className="num" data-label="Recorrido">{formatKm(totals.km)}</td>
              {withTrips && <td className="num" data-label="Viajes">{tripsTotal}</td>}
              <td className="num" data-label="Paradas">{totals.stops}</td>
              <td className="num" data-label="Detenido">{formatMinutes(totals.parkedMinutes)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}

function Chapter({ chapter }) {
  const { summary: s, points } = chapter;
  const longest = longestStop(s);
  const titleId = `${chapterAnchor(s)}-titulo`;
  return (
    <article id={chapterAnchor(s)} className="memoria-chapter" aria-labelledby={titleId}>
      <header className="memoria-chapter-head">
        <h2 id={titleId} className="memoria-chapter-title">{chapterTitle(s)}</h2>
        <p className="memoria-chapter-meta">{chapterSpan(s)}</p>
      </header>

      <div className="memoria-chapter-body">
        <MapPlate summary={s} points={points} longest={longest} />
        <div className="memoria-side">
          <dl className="memoria-figures">
            <Figure label="Recorrido" value={formatKm(s.distanceKm)} />
            <Figure label="Paradas" value={s.stops.length} />
            <Figure label="Detenido" value={formatMinutes(s.parkedMinutes)} />
            <Figure label="En marcha" value={formatMinutes(s.movingMinutes)} />
          </dl>
          {s.trips && (
            <p className="memoria-trips-note">
              <Repeat size={16} aria-hidden="true" />
              <span><strong>{tripsHeadline(s.trips)}</strong>. {tripsReturnedLine(s.trips)}</span>
            </p>
          )}
          {longest && (
            <p className="memoria-flag">
              <Flag size={16} aria-hidden="true" />
              <span>Donde estuvo más tiempo: <strong>{longest.place || 'parada ' + longest.index}, {formatMinutes(longest.minutes)}</strong> (parada {longest.index})</span>
            </p>
          )}
        </div>
      </div>

      <DayStrip summary={s} longestId={longest?.id} />

      {s.trips && <TripsTable summary={s} />}

      {s.stops.length === 0
        ? <p className="memoria-chapter-meta">Este recorrido no trae paradas registradas.</p>
        : <StopsTable summary={s} longestId={longest?.id} />}
    </article>
  );
}

// La jornada de salida a llegada: verde en marcha, verde profundo cada parada numerada y
// rojo la más larga. Los detalles exactos están en la tabla de abajo.
function DayStrip({ summary: s, longestId }) {
  const segments = dayStrip(s);
  const label = `Jornada de ${formatClock(s.start)} a ${formatClock(s.end)}: ${formatMinutes(s.movingMinutes)} en marcha y ${formatMinutes(s.parkedMinutes)} detenido en ${s.stops.length} ${plural(s.stops.length, 'parada')}`;
  return (
    <figure className="memoria-strip">
      <div className="memoria-strip-bar" role="img" aria-label={label}>
        {segments.map((seg, i) => {
          const width = (seg.to - seg.from) * 100;
          const cls = seg.kind === 'moving' ? 'is-moving' : seg.stop.id === longestId ? 'is-longest' : 'is-stop';
          return (
            <span key={i} className={`memoria-strip-seg ${cls}`} style={{ left: `${seg.from * 100}%`, width: `${width}%` }}>
              {seg.kind === 'stop' && width > 3.2 && <b>{seg.stop.index}</b>}
            </span>
          );
        })}
      </div>
      <figcaption className="memoria-strip-axis">
        <span>Salida {formatClock(s.start)}</span>
        <span className="memoria-strip-legend">
          <span className="memoria-key"><i className="k-moving" /> En marcha</span>
          <span className="memoria-key"><i className="k-stop" /> Detenido</span>
        </span>
        <span>Llegada {formatClock(s.end)}</span>
      </figcaption>
    </figure>
  );
}

function Figure({ label, value }) {
  return (
    <div className="memoria-figure">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

// Lámina del mapa: se genera al acercarse a la pantalla (cada una pide sus mosaicos)
const PHONE = typeof window !== 'undefined' && window.matchMedia('(max-width: 820px)').matches;
// En el teléfono la lámina es 4:3 para que la ruta y los números se lean
const PLATE = PHONE ? { width: 600, height: 450 } : { width: 760, height: 400 };

function MapPlate({ summary: s, points, longest }) {
  const [ref, inView] = useInView();
  const [state, setState] = useState({ status: 'idle' });

  useEffect(() => {
    if (!inView) return undefined;
    let alive = true;
    setState({ status: 'loading' });
    renderRouteImage({ key: s.id, points, stops: s.stops, longestId: longest?.id, ...PLATE })
      .then((src) => alive && setState(src ? { status: 'ready', src } : { status: 'empty' }))
      .catch(() => alive && setState({ status: 'error' }));
    return () => { alive = false; };
  }, [inView, s, points, longest]);

  const alt = `Ruta de ${s.unitId} con ${s.stops.length} ${plural(s.stops.length, 'parada numerada', 'paradas numeradas')}`;
  return (
    <figure ref={ref} className="memoria-plate-figure">
      {state.status === 'ready' && <img className="memoria-map" src={state.src} alt={alt} />}
      {(state.status === 'idle' || state.status === 'loading') && (
        <div className="memoria-map" role="status" aria-label="Dibujando el mapa del recorrido" />
      )}
      {state.status === 'empty' && <p className="memoria-map-empty">Este recorrido no trae puntos GPS para dibujar la ruta.</p>}
      {state.status === 'error' && <p className="memoria-map-empty">No se pudo dibujar el mapa. Revisa la conexión y recarga la página.</p>}
      <figcaption>
        {points.length > 1 && <span className="memoria-key"><i className="k-start" /> Salida</span>}
        {points.length > 1 && <span className="memoria-key"><i className="k-end" /> Llegada</span>}
        {s.stops.length > 0 && <span className="memoria-key"><i className="k-stop" /> Parada, en orden</span>}
        {longest && <span className="memoria-key"><i className="k-longest" /> Donde estuvo más tiempo</span>}
      </figcaption>
    </figure>
  );
}

const sameDay = (a, b) => localDateKey(a) === localDateKey(b);

// Un renglón por viaje: de la salida de la base al regreso, con sus destinos
function TripsTable({ summary: s }) {
  const multiDay = !sameDay(s.start, s.end);
  const when = (d) => (multiDay || !sameDay(d, s.start) ? `${dayMonth(d)}, ${formatClock(d)}` : formatClock(d));
  return (
    <section aria-labelledby={`${chapterAnchor(s)}-viajes`}>
      <h3 id={`${chapterAnchor(s)}-viajes`} className="memoria-subtitle">Viajes desde {s.trips.base}</h3>
      <div style={{ overflowX: 'auto' }}>
        <table className="memoria-table memoria-trips">
          <thead>
            <tr>
              <th scope="col">Viaje</th>
              <th scope="col">A dónde fue</th>
              <th scope="col" className="num">Salió</th>
              <th scope="col" className="num">Regresó</th>
              <th scope="col" className="num">Duración</th>
              <th scope="col" className="num">Recorrido</th>
            </tr>
          </thead>
          <tbody>
            {s.trips.trips.map((trip) => (
              <tr key={trip.n}>
                <td className="memoria-stop-no">{trip.n}</td>
                <td className="memoria-trip-where">
                  {trip.destinations.join(' → ')}
                  <span className="memoria-address">
                    {tripStopsLabel(trip)}
                  </span>
                </td>
                <td className="num" data-label="Salió">{when(trip.depart)}</td>
                <td className="num" data-label="Regresó">{trip.returned ? when(trip.back) : <span className="muted">Sin regreso</span>}</td>
                <td className="num" data-label="Duración">{formatMinutes(trip.minutes)}</td>
                <td className="num" data-label="Recorrido">{formatKm(trip.km)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
const dayMonth = (d) => d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });

function StopsTable({ summary: s, longestId }) {
  const multiDay = !sameDay(s.start, s.end);
  const when = (d) => (multiDay || !sameDay(d, s.start) ? `${dayMonth(d)}, ${formatClock(d)}` : formatClock(d));
  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="memoria-table memoria-stops">
        <caption className="sr-only">Paradas de {chapterTitle(s)}, en orden</caption>
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Dónde se detuvo</th>
            <th scope="col" className="num">Llegada</th>
            <th scope="col" className="num">Salida</th>
            <th scope="col" className="num">Cuánto tiempo</th>
          </tr>
        </thead>
        <tbody>
          {s.stops.map((stop) => {
            const isLongest = stop.id === longestId;
            return (
              <tr key={stop.id} className={isLongest ? 'is-longest' : undefined}>
                <td className="memoria-stop-no">{stop.index}</td>
                <td className="memoria-stop-where">
                  <span className="memoria-place">
                    {Number.isFinite(stop.latitude) ? (
                      <a href={googleMapsUrl(stop.latitude, stop.longitude)} target="_blank" rel="noreferrer">
                        {stop.place || 'Ver ubicación'}
                      </a>
                    ) : (stop.place || '—')}
                  </span>
                  {stop.atBase && <span className="memoria-base-tag">Base</span>}
                  {isLongest && <span className="memoria-longest-tag"><Flag size={12} aria-hidden="true" /> Más tiempo</span>}
                  {stop.address && stop.address !== stop.place && <span className="memoria-address">{stop.address}</span>}
                </td>
                <td className="num" data-label="Llegada">{when(stop.arrival)}</td>
                <td className="num" data-label="Salida">{when(stop.departure)}</td>
                <td className="num" data-label="Cuánto tiempo">{formatMinutes(stop.minutes)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
