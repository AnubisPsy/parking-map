import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import MapTypePicker, { MAP_TYPES } from './MapTypePicker';
import { usePref } from '../lib/prefs';
import ParkingLayer from './ParkingLayer';
import MapUnmountGuard from './MapUnmountGuard';
import { usePlayback, TrackStaticLayers, TrackDynamicLayers, PlaybackPanel, parkedStopIds, playerInset } from './TrackPlayback';

const NO_TRACKS = [];
const BACKDROP_ZOOM = 15;

// Respaldo con menos detalle: cada mosaico cubre 64 veces más terreno, así que
// carga aunque el mapa avance rápido (al seguir una unidad con mucho zoom) y se
// ve borroso en vez de en blanco mientras llegan los nítidos de encima. Se monta
// solo con zoom cercano: con minZoom, Leaflet falla al animar el zoom por debajo.
function BackdropLayer({ type }) {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  if (zoom <= BACKDROP_ZOOM) return null;
  return <TileLayer url={type.url} subdomains={type.subdomains} maxNativeZoom={BACKDROP_ZOOM} zIndex={0} />;
}

// `playerReady`: con recorridos, el reproductor aparece un render después que ellos;
// se espera a que esté para medir cuánto tapa
function FitBounds({ parkings, tracks, playerReady }) {
  const map = useMap();
  useEffect(() => {
    if (!playerReady) return;
    const bounds = [
      ...parkings.map(p => [p.latitude, p.longitude]),
      ...tracks.flatMap(t => t.pts.map(p => [p.lat, p.lng])),
    ];
    if (!bounds.length) return;
    // Lo de abajo queda libre para el reproductor, que no debe tapar la ruta ni las paradas
    const fit = () => map.fitBounds(bounds, { paddingTopLeft: [50, 50], paddingBottomRight: [50, 50 + playerInset(map)], maxZoom: 15 });
    // Leaflet descarta un encuadre pedido mientras anima otro zoom (p. ej. llegan los
    // recorridos justo después de los pines): se encuadra al terminar, salvo que antes
    // empiece otro movimiento (p. ej. ir a un registro de la lista), que manda
    if (map._animatingZoom) {
      const cancel = () => map.off('zoomend', pending);
      const pending = () => { map.off('movestart', cancel); fit(); };
      map.once('zoomend', pending);
      map.once('movestart', cancel);
      return () => { map.off('zoomend', pending); map.off('movestart', cancel); };
    }
    fit();
  }, [parkings, tracks, playerReady, map]);
  return null;
}

// `tracks` llega ya preparado con prepareTracks() (puntos en ms, color y paradas)
// `viewKey`: cambia cuando cambia lo que se está viendo y reinicia la reproducción
const isMapType = (id) => MAP_TYPES.some((t) => t.id === id);

export default function MapView({ parkings: latestParkings, unitColors: latestColors, highlightId, onMarkerClick, tracks: latestTracks = NO_TRACKS, viewKey: latestViewKey = '' }) {
  // Con muchos marcadores Leaflet tarda en actualizarse: la lista responde primero y el mapa después
  const parkings = useDeferredValue(latestParkings);
  const unitColors = useDeferredValue(latestColors);
  const tracks = useDeferredValue(latestTracks);
  // Diferido junto con los recorridos, para reiniciar ya con el rango nuevo
  const viewKey = useDeferredValue(latestViewKey);
  const [mapType, setMapType] = usePref('mapType', 'hybrid', isMapType);
  const playback = usePlayback(tracks, viewKey);
  // «Seguir» empieza activo con la primera unidad; si se apaga, queda apagado.
  // 'auto' = nadie lo ha tocado: el mapa empieza a moverse al reproducir o mover la línea de tiempo
  const [followChoice, setFollowId] = useState('auto');
  const followId = followChoice === 'auto' || (followChoice && !tracks.some((t) => t.id === followChoice))
    ? tracks[0]?.id ?? null
    : followChoice;
  const [showRoute, setShowRoute] = useState(true);
  // Texto estable: la capa de pines solo se actualiza al llegar o salir de una parada,
  // no en cada cuadro de la animación
  const parkedKey = parkedStopIds(tracks, playback.time).sort().join('|');
  const parkedIds = useMemo(() => new Set(parkedKey ? parkedKey.split('|') : []), [parkedKey]);
  const followTrack = tracks.find(t => t.id === followId) || null;
  const current = MAP_TYPES.find(t => t.id === mapType);

  const center = useMemo(() => {
    if (!parkings.length) return [15.7764, -86.7920]; // La Ceiba, Honduras
    const lat = parkings.reduce((s, p) => s + p.latitude, 0) / parkings.length;
    const lng = parkings.reduce((s, p) => s + p.longitude, 0) / parkings.length;
    return [lat, lng];
  }, [parkings]);

  return (
    // data-playback-scope: los atajos del reproductor funcionan con el foco en el mapa o en el reproductor
    <div data-playback-scope style={{ position: 'relative', height: '100%', width: '100%' }}>
      <MapContainer
        center={center}
        zoom={12}
        style={{ height: '100%', width: '100%' }}
      >
        <MapUnmountGuard />
        <BackdropLayer key={`${mapType}-fondo`} type={current} />
        <TileLayer
          key={mapType}
          zIndex={1}
          keepBuffer={4}
          attribution={current.attr}
          url={current.url}
          subdomains={current.subdomains}
        />
        {(parkings.length > 0 || tracks.length > 0) && <FitBounds parkings={parkings} tracks={tracks} playerReady={tracks.length === 0 || playback.time != null} />}
        <TrackStaticLayers tracks={tracks} onSeek={playback.seek} showRoute={showRoute} />
        <ParkingLayer
          parkings={parkings}
          unitColors={unitColors}
          highlightId={highlightId}
          onMarkerClick={onMarkerClick}
          parkedIds={parkedIds}
          following={followTrack != null}
        />
        <TrackDynamicLayers tracks={tracks} time={playback.time} followTrack={followTrack} waitForMove={followChoice === 'auto'} showRoute={showRoute} />
      </MapContainer>

      {tracks.length > 0 && (
        <PlaybackPanel tracks={tracks} playback={playback} followId={followId} setFollowId={setFollowId} showRoute={showRoute} setShowRoute={setShowRoute} />
      )}

      <MapTypePicker value={mapType} onChange={setMapType} />
    </div>
  );
}
