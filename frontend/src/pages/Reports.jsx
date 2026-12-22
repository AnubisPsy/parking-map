import { lazy, Suspense, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Plus, Trash2 } from 'lucide-react';
import { useParkings, useReports, useTracks, useUndoableDeleteReport } from '../api/queries';
import { formatDayRange, plural } from '../lib/format';
import { buildChapters, reportTotals, tracksByWeek } from '../lib/routeReport';
import { formatKm } from '../lib/trackSummary';
import { ReportHeader } from '../components/report/parts';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../components/ui/States';

const ReportImportModal = lazy(() => import('../components/ReportImportModal'));
const InfractionImportModal = lazy(() => import('../components/InfractionImportModal'));
const NO_ITEMS = [];

const TABS = [
  { id: 'routes', label: 'Recorridos' },
  { id: 'weekly', label: 'Semanales' },
  { id: 'infractions', label: 'Infracciones' },
];

export default function Reports() {
  const { data: reports = NO_ITEMS, error, isPending, refetch } = useReports();
  const tracksQuery = useTracks();
  const parkingsQuery = useParkings();
  const deleteReport = useUndoableDeleteReport();
  const [activeTab, setActiveTab] = useState('routes');
  const [showImport, setShowImport] = useState(false);

  const weeks = useMemo(() => tracksByWeek(tracksQuery.data ?? NO_ITEMS), [tracksQuery.data]);
  const weekly = reports.filter((r) => !r.type || r.type === 'weekly');
  const infractions = reports.filter((r) => r.type === 'infractions');
  const counts = { routes: weeks.length, weekly: weekly.length, infractions: infractions.length };

  function handleDelete(report) {
    deleteReport(report.id, `Reporte «${report.label || report.week_label}» eliminado`);
  }

  return (
    <div className="page memoria">
      <ReportHeader
        title="Reportes"
        subtitle="Recorridos de la flota, resúmenes semanales e infracciones."
        backTo={null}
        privateView
      >
        {activeTab === 'routes' ? (
          <Link to="/reports/recorridos" className="btn btn-primary"><FileText size={15} /> Elegir periodo</Link>
        ) : (
          <button onClick={() => setShowImport(true)} className="btn btn-primary">
            <Plus size={15} /> {activeTab === 'weekly' ? 'Importar semanal' : 'Importar infracciones'}
          </button>
        )}
      </ReportHeader>

      <nav className="tabs" aria-label="Tipos de reporte">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setActiveTab(t.id)} aria-current={activeTab === t.id ? 'page' : undefined}>
            {t.label} <span className="badge">{counts[t.id]}</span>
          </button>
        ))}
      </nav>

      <main className="scroll-body" tabIndex={0}>
        <div className="memoria-doc" style={{ gap: 16 }}>
          {activeTab === 'routes' ? (
            <RouteWeeks
              weeks={weeks}
              parkings={parkingsQuery.data ?? NO_ITEMS}
              loading={tracksQuery.isPending || parkingsQuery.isPending}
              error={tracksQuery.error || parkingsQuery.error}
              onRetry={() => { tracksQuery.refetch(); parkingsQuery.refetch(); }}
            />
          ) : (
            <ImportedReports
              isWeekly={activeTab === 'weekly'}
              reports={activeTab === 'weekly' ? weekly : infractions}
              loading={isPending}
              error={error}
              onRetry={refetch}
              onImport={() => setShowImport(true)}
              onDelete={handleDelete}
            />
          )}
        </div>
      </main>

      {showImport && (
        <Suspense fallback={null}>
          {activeTab === 'weekly'
            ? <ReportImportModal onClose={() => setShowImport(false)} />
            : <InfractionImportModal onClose={() => setShowImport(false)} />}
        </Suspense>
      )}
    </div>
  );
}

function ListSkeleton({ label }) {
  return (
    <div role="status" aria-label={label} className="stack" style={{ gap: 8 }}>
      {[0, 1, 2].map((i) => <Skeleton key={i} height={64} radius={4} />)}
    </div>
  );
}

// Una fila por semana con recorridos: abre el reporte de esa semana
function RouteWeeks({ weeks, parkings, loading, error, onRetry }) {
  if (loading) return <ListSkeleton label="Cargando recorridos" />;
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  if (weeks.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="Aún no hay recorridos"
        description="Importa un archivo de rastreo GPS en Recorridos y aquí aparecerá su reporte por semana."
        style={{ padding: '60px 20px' }}
        action={<Link to="/recorridos" className="btn btn-primary">Ir a Recorridos</Link>}
      />
    );
  }
  return (
    <>
      <p className="memoria-intro">Cada reporte trae la ruta de cada unidad en el mapa, sus cifras y la lista de paradas. Se puede compartir y descargar en PDF.</p>
      <ul className="memoria-list">
        {weeks.map((w) => <WeekRow key={w.from} week={w} parkings={parkings} />)}
      </ul>
    </>
  );
}

function WeekRow({ week, parkings }) {
  const totals = useMemo(() => reportTotals(buildChapters(week.tracks, parkings)), [week, parkings]);
  const to = `/reports/recorridos?${new URLSearchParams({ desde: week.from, hasta: week.to })}`;
  return (
    <li className="memoria-row">
      <Link to={to} className="memoria-row-link">
        <span className="memoria-row-name">Semana del {formatDayRange(week.from, week.to)}</span>
        <span className="memoria-row-meta">
          {totals.units} {plural(totals.units, 'unidad', 'unidades')} · {totals.tracks} {plural(totals.tracks, 'recorrido')}
        </span>
      </Link>
      <div className="memoria-row-stats">
        <span><strong>{formatKm(totals.km)}</strong></span>
        <span><strong>{totals.stops}</strong> {plural(totals.stops, 'parada')}</span>
      </div>
      <span aria-hidden="true" />
    </li>
  );
}

function ImportedReports({ isWeekly, reports, loading, error, onRetry, onImport, onDelete }) {
  if (loading) return <ListSkeleton label="Cargando reportes" />;
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  if (reports.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title={isWeekly ? 'Sin reportes semanales' : 'Sin reportes de infracciones'}
        description={isWeekly ? 'Importa tu archivo Excel semanal para verlo aquí.' : 'Importa el archivo de infracciones del sistema GPS.'}
        style={{ padding: '60px 20px' }}
        action={<button onClick={onImport} className="btn btn-primary"><Plus size={15} /> Importar</button>}
      />
    );
  }
  return (
    <ul className="memoria-list">
      {reports.map((r) => <ReportRow key={r.id} report={r} onDelete={() => onDelete(r)} />)}
    </ul>
  );
}

function ReportRow({ report: r, onDelete }) {
  const isInfraction = r.type === 'infractions';
  const label = r.label || r.week_label;
  return (
    <li className="memoria-row">
      <Link to={`/reports/${r.id}`} className="memoria-row-link">
        <span className="memoria-row-name">{isInfraction ? 'Infracciones' : 'Semana'} del {formatDayRange(r.date_from, r.date_to)}</span>
        <span className="memoria-row-meta">{isInfraction ? 'Reporte de infracciones' : 'Reporte semanal'}</span>
      </Link>
      <div className="memoria-row-stats">
        {isInfraction ? (
          <span><strong>{r.summary.infractions}</strong> infracciones</span>
        ) : (
          <>
            <span><strong>{r.summary.voltage_drops}</strong> caídas</span>
            <span><strong>{r.summary.non_deployed}</strong> sin salir</span>
            <span><strong>{r.summary.late_departures}</strong> tardías</span>
          </>
        )}
      </div>
      <button onClick={onDelete} className="icon-btn icon-btn-danger" aria-label={`Eliminar reporte ${label}`} title="Eliminar reporte">
        <Trash2 size={15} />
      </button>
    </li>
  );
}
