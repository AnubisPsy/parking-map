import { useMemo } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Download, Route } from 'lucide-react';
import { useShareData } from '../api/queries';
import LinkMessage from '../components/ui/LinkMessage';
import { buildUnitColors, NEUTRAL } from '../lib/colors';
import { plural } from '../lib/format';
import { clipTracks, localDateKey, stopInWindow } from '../lib/parkingGroups';
import { summarizeTrack } from '../lib/trackSummary';
import { buildChapters, reportPeriod } from '../lib/routeReport';
import RouteReportView from '../components/report/RouteReport';
import { downloadTracks, TrackDetail, TrackList } from '../components/tracks/TrackReport';
import { SharedHeader, ShareNote } from '../components/ui/AppHeader';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorState, FullPageMessage } from '../components/ui/States';

const ROUTES = { report: 'report', parking: 'map' };

export default function SharedTracks() {
  const { token } = useParams();
  const { data, error, isPending, refetch } = useShareData(token);

  if (isPending) {
    return (
      <div className="page">
        <div className="app-header" />
        <div role="status" aria-label="Cargando recorridos" className="content tracks-layout" style={{ maxWidth: 1240, padding: 20 }}>
          <Skeleton height={320} radius={12} />
          <Skeleton height={420} radius={12} />
        </div>
      </div>
    );
  }

  if (error) {
    if (error.status === 410) {
      return <LinkMessage expired />;
    }
    if (error.status === 404) {
      return <LinkMessage />;
    }
    return (
      <FullPageMessage>
        <h1 className="page-title">Recorridos compartidos</h1>
        <ErrorState title="Error al cargar los recorridos" error={error} onRetry={refetch} />
      </FullPageMessage>
    );
  }

  if (data.type !== 'tracks') return <Navigate to={`/${ROUTES[data.type]}/${token}`} replace />;
  return <SharedRouteReport data={data} />;
}

// Reporte de recorridos compartido: el mismo documento Madeyso que en la parte privada
function SharedRouteReport({ data }) {
  const chapters = useMemo(() => buildChapters(data.tracks, data.parkings), [data]);
  return (
    <RouteReportView
      chapters={chapters}
      period={reportPeriod(chapters)}
      expiresAt={data.expires_at}
      fileStem={`reporte-recorridos-${localDateKey(new Date())}`}
    />
  );
}

// Explorador de recorridos dentro de un mapa compartido (pestaña Recorridos).
// `nav`: secciones del encabezado. `win`: días a los que se recortan los recorridos
// (las fechas con las que se compartió el mapa).
export function SharedTracksView({ data, nav, win }) {
  const { tracks, parkings } = data;
  const [searchParams, setSearchParams] = useSearchParams();
  const unitColors = useMemo(() => buildUnitColors([...parkings, ...tracks]), [parkings, tracks]);
  const summaries = useMemo(() => {
    const shown = win ? clipTracks(tracks, win) : tracks;
    const stops = win ? parkings.filter((p) => stopInWindow(p, win)) : parkings;
    return shown.map((t) => summarizeTrack(t, stops)).sort((a, b) => b.start - a.start);
  }, [tracks, parkings, win]);
  const selected = summaries.find((s) => s.id === searchParams.get('track')) ?? summaries[0];
  // Conserva las fechas y la agrupación del enlace al elegir otro recorrido
  const select = (id) => setSearchParams((prev) => { prev.set('track', id); return prev; }, { replace: true });
  const single = summaries.length === 1;

  return (
    <div className="page">
      <SharedHeader nav={nav}>
        <ShareNote expiresAt={data.expires_at} />
      </SharedHeader>

      <section className="page-head" aria-label="Encabezado de la página">
        <div>
          <h1 className="page-title">Reporte de recorridos</h1>
          <p className="page-subtitle">
            {summaries.length} {plural(summaries.length, 'recorrido')}: dónde se detuvo cada unidad, a qué hora y cuánto tiempo.
          </p>
        </div>
        {!single && summaries.length > 0 && (
          <button className="btn btn-primary" onClick={() => downloadTracks(summaries, `recorridos-${localDateKey(new Date())}.xlsx`)}>
            <Download size={15} /> Exportar todos ({summaries.length})
          </button>
        )}
      </section>

      <main className="scroll-body" tabIndex={0}>
        <div className="content" style={{ maxWidth: 1240 }}>
          {!selected ? (
            <EmptyState icon={Route} title="Sin recorridos" description="Este enlace no incluye recorridos." style={{ padding: '60px 20px' }} />
          ) : single ? (
            <TrackDetail summary={selected} color={unitColors[selected.unitId] || NEUTRAL} />
          ) : (
            <div className="tracks-layout">
              <TrackList summaries={summaries} selectedId={selected.id} unitColors={unitColors} onSelect={select} />
              <TrackDetail summary={selected} color={unitColors[selected.unitId] || NEUTRAL} />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
