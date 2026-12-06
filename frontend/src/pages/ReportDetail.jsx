import { lazy, Suspense, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Search, Share2 } from 'lucide-react';
import { useReport, useReports } from '../api/queries';
import WeeklyReportView from '../components/report/WeeklyReportView';
import AppHeader from '../components/ui/AppHeader';
import { ReportSkeleton } from '../components/ui/Skeleton';
import { ErrorState, FullPageMessage } from '../components/ui/States';
import InfractionDetail from './InfractionDetail';

const ReportShareModal = lazy(() => import('../components/report/ReportShareModal'));

// Cifras del reporte del mismo tipo que termina justo antes de este, para comparar
function previousOf(report, reports = []) {
  const type = report.type || 'weekly';
  const before = reports
    .filter((r) => (r.type || 'weekly') === type && r.date_to < report.date_from)
    .sort((a, b) => b.date_to.localeCompare(a.date_to));
  return before[0]?.summary ?? null;
}

export default function ReportDetail() {
  const { id } = useParams();
  const { data: report, error, isPending, refetch } = useReport(id);
  const [showShare, setShowShare] = useState(false);
  const { data: reports } = useReports();
  const previous = report && previousOf(report, reports);

  if (isPending) return <ReportSkeleton />;

  if (error) {
    return (
      <FullPageMessage header={<AppHeader />}>
        {error.status === 404 ? (
          <>
            <Search size={36} color="var(--ink-3)" aria-hidden="true" />
            <h1 className="page-title">Reporte no encontrado</h1>
            <p className="muted">Es posible que haya sido eliminado.</p>
          </>
        ) : (
          <>
            <h1 className="page-title">Reporte</h1>
            <ErrorState error={error} onRetry={refetch} />
          </>
        )}
        <Link to="/reports" className="btn btn-secondary">Volver a reportes</Link>
      </FullPageMessage>
    );
  }

  if (report.type === 'infractions') return <InfractionDetail report={report} id={id} previous={previous} />;

  return (
    <>
      <WeeklyReportView
        report={report}
        backTo="/reports"
        previous={previous}
        actions={(
          <button onClick={() => setShowShare(true)} className="btn btn-secondary">
            <Share2 size={15} /> Compartir
          </button>
        )}
      />
      {showShare && (
        <Suspense fallback={null}>
          <ReportShareModal reportId={id} title="Compartir reporte" onClose={() => setShowShare(false)} />
        </Suspense>
      )}
    </>
  );
}
