import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FileSpreadsheet, Link2, List, MapPin, MoreHorizontal, PencilLine, Plus, Route, Share2, Trash2,
} from 'lucide-react';
import {
  useApplyImportedTracks,
  useDeleteAllParkings,
  useParkings,
  useTracks,
  useUndoableDeleteParking,
  useUndoableDeleteTrack,
  useUndoableDeleteUnit,
} from '../api/queries';
import { buildUnitColors } from '../lib/colors';
import { plural } from '../lib/format';
import { clipTracks, GROUP_OPTIONS, trackWindow } from '../lib/parkingGroups';
import { readPref, writePref } from '../lib/prefs';
import { prepareTracks } from '../lib/tracks';
import { useParkingFilters } from '../hooks/useParkingFilters';
import { useTrackSelection } from '../hooks/useTrackSelection';
import { useConfirm } from '../components/ConfirmModal';
import GroupedParkingList from '../components/parking/GroupedParkingList';
import { DateRangeFilter, GroupPicker } from '../components/parking/SidebarControls';
import TracksPanel from '../components/parking/TracksPanel';
import AppHeader from '../components/ui/AppHeader';
import Menu from '../components/ui/Menu';
import MobileViewSwitch, { useMobileView } from '../components/ui/MobileViewSwitch';
import { ListSkeleton, MapSkeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../components/ui/States';

// El mapa es el contenido principal: se descarga a la vez que los datos, no después
const mapViewModule = import('../components/MapView');
const MapView = lazy(() => mapViewModule);
const ParkingForm = lazy(() => import('../components/ParkingForm'));
const ShareLinkModal = lazy(() => import('../components/ShareLinkModal'));
const TrackImportModal = lazy(() => import('../components/TrackImportModal'));
const SharesListModal = lazy(() => import('../components/SharesListModal'));

const NO_PARKINGS = [];
const NO_TRACKS = [];

// Nombre del grupo abierto en la lista, para el resumen de lo que se comparte
function openGroupLabel({ groupBy, groups, filterKey }) {
  if (filterKey === 'all') return null;
  const [day, unitId] = filterKey.split('||');
  const group = groups.find((g) => g.key === (groupBy === 'date_unit' ? day : filterKey));
  if (!group) return null;
  const sub = unitId ? group.subgroups?.find((sg) => sg.key === filterKey) : null;
  return sub ? `${group.label} · ${sub.label}` : group.label;
}

// ", incluidos 6 que no se ven porque sus recorridos están desmarcados"
function hiddenNote(hidden) {
  if (hidden <= 0) return '';
  return hidden === 1
    ? ', incluido 1 que no se ve porque su recorrido está desmarcado'
    : `, incluidos ${hidden} que no se ven porque sus recorridos están desmarcados`;
}

const willDelete = (n) => (n === 1 ? 'Se eliminará el único registro' : `Se eliminarán los ${n} registros`);
// "Tabla de paradas" abre el recorrido que se está viendo (el primero marcado)
function stopsLink(tracks, isSelected) {
  const track = tracks.find((t) => isSelected(t.id)) ?? tracks[0];
  return track ? `/recorridos?track=${encodeURIComponent(track.id)}` : '/recorridos';
}

// "Armar reporte": las unidades de los recorridos marcados (o todas las que se ven) y las
// fechas abiertas, para enviar la ruta con sus paradas en PDF
function reportLink(tracks, isSelected, win) {
  const marked = tracks.filter((t) => isSelected(t.id));
  const units = [...new Set((marked.length ? marked : tracks).map((t) => t.unit_id))];
  const params = new URLSearchParams();
  if (win.from) params.set('desde', win.from);
  if (win.to) params.set('hasta', win.to);
  if (units.length) params.set('unidad', units.join(','));
  return `/reports/recorridos?${params}`;
}

const isGroupBy = (id) => GROUP_OPTIONS.some((o) => o.id === id);
const VIEW_PARAMS = ['groupBy', 'from', 'to', 'open'];

// La vista llega en la dirección (un enlace guardado o compartido) o, si no, se usa la
// agrupación que se eligió la última vez. Sin `groupBy` en la dirección es "Unidad".
function initialView(params) {
  if (!VIEW_PARAMS.some((k) => params.has(k))) return { groupBy: readPref('groupBy', 'unit', isGroupBy) };
  const groupBy = params.get('groupBy');
  return {
    groupBy: isGroupBy(groupBy) ? groupBy : 'unit',
    from: params.get('from'),
    to: params.get('to'),
    open: params.get('open'),
  };
}

const deleted = (n) => (n === 1 ? '1 registro eliminado' : `${n} registros eliminados`);

export default function Home() {
  const parkingsQuery = useParkings();
  const tracksQuery = useTracks();
  const parkings = parkingsQuery.data ?? NO_PARKINGS;
  const tracks = tracksQuery.data ?? NO_TRACKS;
  const loading = parkingsQuery.isPending || tracksQuery.isPending;
  const failed = parkingsQuery.error || tracksQuery.error;

  // Borrar un registro, una unidad o un recorrido se puede deshacer; borrar todo pide confirmación
  const deleteParking = useUndoableDeleteParking();
  const deleteByUnit = useUndoableDeleteUnit();
  const deleteAll = useDeleteAllParkings();
  const deleteTrack = useUndoableDeleteTrack();
  const applyImportedTracks = useApplyImportedTracks();
  const { confirm, dialog } = useConfirm();

  const [modal, setModal] = useState(null);
  const closeModal = () => setModal(null);

  const [searchParams, setSearchParams] = useSearchParams();
  // Los recorridos empiezan desmarcados; uno recién importado, o el que se abrió con
  // "Ver en el mapa" (`?track=`), aparece marcado
  const [linkedTrack] = useState(() => searchParams.get('track'));
  const trackSelection = useTrackSelection(tracks, parkings, linkedTrack ? [linkedTrack] : []);
  const shownParkings = trackSelection.visibleParkings;

  // Las unidades que solo tienen recorrido (sin estacionamientos) también reciben color
  const unitColors = useMemo(() => buildUnitColors([...parkings, ...tracks]), [parkings, tracks]);
  const hiddenCount = parkings.length - shownParkings.length;
  const [startView] = useState(() => initialView(searchParams));
  const filters = useParkingFilters(shownParkings, unitColors, startView);
  const { groupBy, groups, visibleParkings, groupFiltered, highlightId, setHighlightId } = filters;

  // La dirección refleja lo que se ve: se puede guardar, recargar o volver a ella
  useEffect(() => {
    writePref('groupBy', groupBy);
    const view = {
      groupBy: groupBy === 'unit' ? null : groupBy,
      from: filters.appliedFrom,
      to: filters.appliedTo,
      open: filters.filterKey === 'all' ? null : filters.filterKey,
    };
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      // La selección de recorridos no vive en la dirección: `track` solo sirve al llegar
      next.delete('track');
      VIEW_PARAMS.forEach((k) => (view[k] ? next.set(k, view[k]) : next.delete(k)));
      return next.toString() === prev.toString() ? prev : next;
    }, { replace: true });
  }, [groupBy, filters.appliedFrom, filters.appliedTo, filters.filterKey, setSearchParams]);

  // Abrir un día o una unidad en la lista, o elegir fechas, recorta la ruta y el reproductor
  const trackWin = useMemo(
    () => trackWindow({ groupBy, filterKey: filters.filterKey, appliedFrom: filters.appliedFrom, appliedTo: filters.appliedTo }),
    [groupBy, filters.filterKey, filters.appliedFrom, filters.appliedTo],
  );
  const rangeTracks = useMemo(() => clipTracks(tracks, trackWin), [tracks, trackWin]);
  const mapTracks = useMemo(
    () => prepareTracks(rangeTracks.filter((t) => trackSelection.isSelected(t.id)), unitColors, parkings, trackWin),
    [rangeTracks, trackSelection.isSelected, unitColors, parkings, trackWin],
  );

  const setAllTracks = (visible) => trackSelection.setMany(rangeTracks.map((t) => t.id), visible);

  function handleTracksImported(results) {
    applyImportedTracks(results);
    trackSelection.setMany(results.map((r) => r.track.id), true);
  }

  function handleDeleteTrack(track) {
    const stops = parkings.filter((p) => p.track_id === track.id).length;
    const highlighted = parkings.find((p) => p.id === highlightId);
    if (highlighted?.track_id === track.id) setHighlightId(null);
    deleteTrack(track.id, `Recorrido de ${track.unit_id} eliminado${stops ? ` con sus ${stops} ${plural(stops, 'parada')}` : ''}`);
  }

  function handleDeleteGroup(group) {
    // Se borran todos los de la unidad, también los que no se ven por estar en recorridos desmarcados
    const total = parkings.filter((p) => p.unit_id === group.unitId).length;
    filters.resetSelection();
    deleteByUnit(group.unitId, `${group.label}: ${deleted(total)}`);
  }

  async function handleDeleteAll() {
    const unitCount = new Set(parkings.map((p) => p.unit_id)).size;
    const ok = await confirm({
      title: '¿Eliminar todos los registros?',
      message: `${willDelete(parkings.length)} de ${unitCount} ${plural(unitCount, 'unidad', 'unidades')}${hiddenNote(hiddenCount)}. Los recorridos se conservan. Esta acción no se puede deshacer.`,
    });
    if (!ok) return;
    filters.resetSelection();
    deleteAll.mutate();
  }

  function handleDeleteOne(id) {
    if (highlightId === id) setHighlightId(null);
    deleteParking(id, deleted(1));
  }

  function retry() {
    if (parkingsQuery.isError) parkingsQuery.refetch();
    if (tracksQuery.isError) tracksQuery.refetch();
  }

  const showControls = !loading && !failed && parkings.length > 0;
  const [mobileView, setMobileView] = useMobileView({
    hasMapContent: loading || visibleParkings.length > 0 || mapTracks.length > 0,
    highlightId,
  });

  return (
    <div className="page">
      <AppHeader>
        <Menu
          label="Compartir"
          icon={Share2}
          hideLabelOnSmall
          items={[
            {
              label: 'Crear enlace del mapa',
              description: 'Vista de solo lectura para otras personas',
              icon: Link2,
              disabled: parkings.length === 0,
              onSelect: () => setModal('share'),
            },
            { label: 'Mis enlaces', description: 'Ver, copiar o revocar', icon: List, onSelect: () => setModal('shares') },
          ]}
        />
        <Menu
          label="Agregar"
          icon={Plus}
          hideLabelOnSmall
          buttonClass="btn btn-primary"
          items={[
            { label: 'Importar Excel', description: 'Recorrido y paradas del GPS', icon: FileSpreadsheet, onSelect: () => setModal('import') },
            { label: 'Nuevo registro', description: 'Agregar uno manualmente', icon: PencilLine, onSelect: () => setModal('form') },
          ]}
        />
      </AppHeader>

      <div className="split" data-view={mobileView}>
        <aside className="sidebar" aria-label="Filtros y registros">
          <div className="sidebar-head">
            <div className="row-between">
              <div>
                <h1 className="sidebar-title">Estacionamientos</h1>
                <p className="small muted">
                  {shownParkings.length} {plural(shownParkings.length, 'registro')} · {groups.length} {plural(groups.length, 'grupo')}
                  {hiddenCount > 0 && ` · ${hiddenCount} en recorridos desmarcados`}
                </p>
              </div>
              {parkings.length > 0 && (
                <Menu
                  label="Más opciones"
                  icon={MoreHorizontal}
                  iconOnly
                  buttonClass="icon-btn"
                  items={[{ label: 'Eliminar todos los registros', icon: Trash2, danger: true, onSelect: handleDeleteAll }]}
                />
              )}
            </div>
            {showControls && (
              <>
                <GroupPicker groupBy={groupBy} onChange={filters.changeGroupBy} />
                {groupFiltered.length > 0 && (
                  <DateRangeFilter
                    from={filters.dateFrom}
                    to={filters.dateTo}
                    onFromChange={filters.setDateFrom}
                    onToChange={filters.setDateTo}
                    resultCount={visibleParkings.length}
                  />
                )}
              </>
            )}
          </div>

          {tracks.length > 0 && (
            <TracksPanel
              tracks={rangeTracks}
              parkings={parkings}
              view={trackWin}
              onGroupByDate={groupBy === 'date' || groupBy === 'date_unit' ? null : () => filters.changeGroupBy('date')}
              selectedCount={mapTracks.length}
              isSelected={trackSelection.isSelected}
              unitColors={unitColors}
              onToggle={trackSelection.toggle}
              onSetAll={setAllTracks}
              onDelete={handleDeleteTrack}
              stopsTo={stopsLink(rangeTracks, trackSelection.isSelected)}
              reportTo={reportLink(rangeTracks, trackSelection.isSelected, trackWin)}
              onShowRoute={() => { setAllTracks(true); setMobileView('map'); }}
            />
          )}

          {loading && <div style={{ padding: 12 }}><ListSkeleton /></div>}
          {!loading && failed && <ErrorState error={failed} onRetry={retry} />}
          {!loading && !failed && parkings.length === 0 && (
            <EmptyState
              icon={MapPin}
              title="Aún no hay registros"
              description="Importa un Excel del sistema GPS para verlos en el mapa."
              action={(
                <>
                  <button onClick={() => setModal('import')} className="btn btn-primary">
                    <FileSpreadsheet size={15} /> Importar Excel
                  </button>
                  <button onClick={() => setModal('form')} className="btn btn-secondary">Agregar manualmente</button>
                </>
              )}
            />
          )}
          {!loading && parkings.length > 0 && shownParkings.length === 0 && (
            <EmptyState
              icon={Route}
              title="Registros ocultos"
              description="Son paradas de recorridos desmarcados. Marca un recorrido arriba para verlas."
              action={<button onClick={() => setAllTracks(true)} className="btn btn-secondary">Mostrar todos los recorridos</button>}
            />
          )}
          {!loading && shownParkings.length > 0 && (
            <GroupedParkingList
              filters={filters}
              unitColors={unitColors}
              totalCount={shownParkings.length}
              visibleCount={visibleParkings.length}
              onDeleteGroup={handleDeleteGroup}
              onDeleteItem={handleDeleteOne}
            />
          )}
        </aside>

        <main className="map-area">
          {loading ? <MapSkeleton /> : (
            <Suspense fallback={<MapSkeleton />}>
              <MapView
                parkings={visibleParkings}
                unitColors={unitColors}
                highlightId={highlightId}
                onMarkerClick={filters.toggleHighlight}
                tracks={mapTracks}
                viewKey={`${groupBy}|${filters.filterKey}|${filters.appliedFrom}|${filters.appliedTo}`}
              />
            </Suspense>
          )}
        </main>
        <MobileViewSwitch view={mobileView} onChange={setMobileView} listCount={loading ? null : shownParkings.length} />
      </div>

      <Suspense fallback={null}>
        {modal === 'form' && (
          <ParkingForm onCreated={(p) => setHighlightId(p.id)} onClose={closeModal} />
        )}
        {modal === 'share' && (
          <ShareLinkModal
            view={{
              groupBy,
              openKey: filters.filterKey,
              openLabel: openGroupLabel(filters),
              from: filters.appliedFrom,
              to: filters.appliedTo,
              unitId: trackWin.unitId,
              hiddenTracks: trackSelection.hiddenTracks,
              recordCount: visibleParkings.length,
            }}
            onClose={closeModal}
          />
        )}
        {modal === 'import' && (
          <TrackImportModal onImported={handleTracksImported} onClose={closeModal} />
        )}
        {modal === 'shares' && <SharesListModal onClose={closeModal} />}
      </Suspense>
      {dialog}
    </div>
  );
}
