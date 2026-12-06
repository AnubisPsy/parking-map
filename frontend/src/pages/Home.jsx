import { lazy, Suspense, useMemo, useState } from 'react';
import {
  FileSpreadsheet, Link2, List, MapPin, MoreHorizontal, PencilLine, Plus, Route, Share2, Trash2,
} from 'lucide-react';
import {
  useApplyImportedTracks,
  useDeleteAllParkings,
  useDeleteParking,
  useDeleteParkingsByUnit,
  useDeleteTrack,
  useParkings,
  useTracks,
} from '../api/queries';
import { buildUnitColors } from '../lib/colors';
import { plural } from '../lib/format';
import { clipTracks, trackWindow } from '../lib/parkingGroups';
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
const ImportModal = lazy(() => import('../components/ImportModal'));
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

export default function Home() {
  const parkingsQuery = useParkings();
  const tracksQuery = useTracks();
  const parkings = parkingsQuery.data ?? NO_PARKINGS;
  const tracks = tracksQuery.data ?? NO_TRACKS;
  const loading = parkingsQuery.isPending || tracksQuery.isPending;
  const failed = parkingsQuery.error || tracksQuery.error;

  const deleteParking = useDeleteParking();
  const deleteByUnit = useDeleteParkingsByUnit();
  const deleteAll = useDeleteAllParkings();
  const deleteTrack = useDeleteTrack();
  const applyImportedTracks = useApplyImportedTracks();
  const { confirm, dialog } = useConfirm();

  const [modal, setModal] = useState(null);
  const closeModal = () => setModal(null);

  // Los recorridos empiezan desmarcados; uno recién importado aparece marcado
  const trackSelection = useTrackSelection(tracks, parkings);
  const shownParkings = trackSelection.visibleParkings;

  // Las unidades que solo tienen recorrido (sin estacionamientos) también reciben color
  const unitColors = useMemo(() => buildUnitColors([...parkings, ...tracks]), [parkings, tracks]);
  const hiddenCount = parkings.length - shownParkings.length;
  const filters = useParkingFilters(shownParkings, unitColors);
  const { groupBy, groups, visibleParkings, groupFiltered, highlightId, setHighlightId } = filters;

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

  async function handleDeleteTrack(track) {
    const ok = await confirm({
      title: `¿Eliminar el recorrido de ${track.unit_id}?`,
      message: 'Se eliminará el recorrido y los estacionamientos que se importaron con él. Esta acción no se puede deshacer.',
    });
    if (!ok) return;
    const highlighted = parkings.find((p) => p.id === highlightId);
    if (highlighted?.track_id === track.id) setHighlightId(null);
    deleteTrack.mutate(track.id);
  }

  async function handleDeleteGroup(group) {
    // Se borran todos los de la unidad, también los que no se ven por estar en recorridos desmarcados
    const total = parkings.filter((p) => p.unit_id === group.unitId).length;
    const ok = await confirm({
      title: `¿Eliminar los registros de ${group.label}?`,
      message: `${willDelete(total)}${hiddenNote(total - group.count)}. Los recorridos se conservan. Esta acción no se puede deshacer.`,
    });
    if (!ok) return;
    filters.resetSelection();
    deleteByUnit.mutate(group.unitId);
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

  async function handleDeleteOne(id) {
    const ok = await confirm({
      title: '¿Eliminar este registro?',
      message: 'Esta acción no se puede deshacer.',
    });
    if (!ok) return;
    if (highlightId === id) setHighlightId(null);
    deleteParking.mutate(id);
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
            { label: 'Importar estacionamientos', description: 'Desde un Excel del GPS', icon: FileSpreadsheet, onSelect: () => setModal('import') },
            { label: 'Importar rastreo GPS', description: 'Recorridos con sus paradas', icon: Route, onSelect: () => setModal('tracks') },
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
                  {hiddenCount > 0 && ` · ${hiddenCount} ${plural(hiddenCount, 'oculto')}`}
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
              view={trackWin}
              onGroupByDate={groupBy === 'date' || groupBy === 'date_unit' ? null : () => filters.changeGroupBy('date')}
              selectedCount={mapTracks.length}
              isSelected={trackSelection.isSelected}
              unitColors={unitColors}
              onToggle={trackSelection.toggle}
              onSetAll={setAllTracks}
              onDelete={handleDeleteTrack}
            />
          )}

          {loading && <div style={{ padding: 12 }}><ListSkeleton /></div>}
          {!loading && failed && <ErrorState message={failed.message} onRetry={retry} />}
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
          <ImportModal onImported={(created) => setHighlightId(created[0]?.id ?? null)} onClose={closeModal} />
        )}
        {modal === 'tracks' && (
          <TrackImportModal onImported={handleTracksImported} onClose={closeModal} />
        )}
        {modal === 'shares' && <SharesListModal onClose={closeModal} />}
      </Suspense>
      {dialog}
    </div>
  );
}
