import { lazy, Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Share2 } from 'lucide-react';
import { useParkings, useTracks } from '../api/queries';
import { plural } from '../lib/format';
import { localDateKey, tracksInRange } from '../lib/parkingGroups';
import { buildChapters, reportPeriod } from '../lib/routeReport';
import RouteReportView from '../components/report/RouteReport';
import { ReportHeader } from '../components/report/parts';
import AppHeader from '../components/ui/AppHeader';
import DatePresets from '../components/ui/DatePresets';
import { Skeleton } from '../components/ui/Skeleton';
import { ErrorState, FullPageMessage } from '../components/ui/States';

const TracksShareModal = lazy(() => import('../components/tracks/TracksShareModal'));
const NO_ITEMS = [];

// Reporte de recorridos de la parte privada. El periodo y la unidad viven en la URL
// (?desde=&hasta=&unidad=), así el reporte se puede abrir desde Recorridos o Reportes.
export default function RouteReport() {
  const tracksQuery = useTracks();
  const parkingsQuery = useParkings();
  const tracks = tracksQuery.data ?? NO_ITEMS;
  const parkings = parkingsQuery.data ?? NO_ITEMS;
  const [params, setParams] = useSearchParams();
  const from = params.get('desde') || '';
  const to = params.get('hasta') || '';
  const unit = params.get('unidad') || '';
  const [showShare, setShowShare] = useState(false);

  const units = useMemo(() => [...new Set(tracks.map((t) => t.unit_id))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true })), [tracks]);
  const chapters = useMemo(
    () => buildChapters(tracksInRange(tracks, from, to).filter((t) => !unit || t.unit_id === unit), parkings),
    [tracks, parkings, from, to, unit],
  );

  // Sin fechas elegidas, los campos muestran el periodo que cubren los recorridos
  const shownFrom = from || (chapters.length ? localDateKey(new Date(Math.min(...chapters.map((c) => c.summary.start.getTime())))) : '');
  const shownTo = to || (chapters.length ? localDateKey(new Date(Math.max(...chapters.map((c) => c.summary.end.getTime())))) : '');

  function update(next) {
    setParams((prev) => {
      Object.entries(next).forEach(([k, v]) => (v ? prev.set(k, v) : prev.delete(k)));
      return prev;
    }, { replace: true });
  }

  if (tracksQuery.isPending || parkingsQuery.isPending) {
    return (
      <div className="page memoria">
        <ReportHeader title="Reporte de recorridos" backTo="/reports" />
        <div role="status" aria-label="Cargando el reporte" className="memoria-doc" style={{ padding: 24, width: '100%' }}>
          <Skeleton height={36} radius={4} />
          <Skeleton height={400} radius={4} />
        </div>
      </div>
    );
  }

  const failed = tracksQuery.error || parkingsQuery.error;
  if (failed) {
    return (
      <FullPageMessage header={<AppHeader />}>
        <h1 className="page-title">Reporte de recorridos</h1>
        <ErrorState error={failed} onRetry={() => { tracksQuery.refetch(); parkingsQuery.refetch(); }} />
      </FullPageMessage>
    );
  }

  const period = reportPeriod(chapters, from, to);
  const stem = `reporte-recorridos-${from || 'inicio'}-${to || 'hoy'}${unit ? `-${unit}` : ''}`.replace(/[^\w-]+/g, '-');

  return (
    <>
      <RouteReportView
        chapters={chapters}
        period={period || 'Todos los recorridos'}
        backTo="/reports"
        fileStem={stem}
        extraActions={chapters.length > 0 && (
          <button className="btn btn-secondary" onClick={() => setShowShare(true)}>
            <Share2 size={15} /> Compartir
          </button>
        )}
        controls={(
          <section className="memoria-controls" aria-label="Periodo y unidad del reporte">
            <div className="memoria-controls-inner">
            <select value={unit} onChange={(e) => update({ unidad: e.target.value })} className="input input-sm" aria-label="Unidad">
              <option value="">Todas las unidades</option>
              {units.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
            <label>
              Desde
              <input type="date" value={shownFrom} max={shownTo || undefined} onChange={(e) => update({ desde: e.target.value })} className="input input-sm" />
            </label>
            <label>
              Hasta
              <input type="date" value={shownTo} min={shownFrom || undefined} onChange={(e) => update({ hasta: e.target.value })} className="input input-sm" />
            </label>
            <DatePresets from={from} to={to} onChange={(f, t) => update({ desde: f, hasta: t })} />
            <span role="status" className="small">
              {chapters.length} {plural(chapters.length, 'recorrido')}
            </span>
            </div>
          </section>
        )}
      />
      {showShare && chapters.length > 0 && (
        <Suspense fallback={null}>
          <TracksShareModal
            selected={chapters[0].summary}
            summaries={chapters.map((c) => c.summary)}
            defaultScope="all"
            onClose={() => setShowShare(false)}
          />
        </Suspense>
      )}
    </>
  );
}
