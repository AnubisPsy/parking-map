import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { NEUTRAL } from '../lib/colors';
import { formatDateTime, formatDuration } from '../lib/format';
import { knownPlaces, placeLabel } from '../lib/places';

// Por debajo de este número cada parada se ve como su propio pin
const CLUSTER_MIN_MARKERS = 200;

const pinIcons = new Map();

const NO_IDS = new Set();
const PARKED = '#d92d20';

// Un icono compartido por color y estado: Leaflet no tiene que reconstruir nada al reutilizarlo
function getPinIcon(color, highlighted, parked = false) {
  const key = `${color}|${highlighted}|${parked}`;
  if (!pinIcons.has(key)) pinIcons.set(key, createPinIcon(color, highlighted, parked));
  return pinIcons.get(key);
}

const PIN_PATH = 'M14 0C6.268 0 0 6.268 0 14c0 9.9 12.43 21.49 12.96 22.01a1.4 1.4 0 002.08 0C15.57 35.49 28 23.9 28 14 28 6.268 21.732 0 14 0z';

// El pin va relleno del color de la unidad, con la P en un disco blanco que se lee
// sobre cualquier color. El estado no cambia el color de la unidad:
// seleccionado es más grande y con anillo oscuro; estacionado durante la
// reproducción lleva el disco rojo (el rojo no está en la paleta de unidades).
function createPinIcon(color, highlighted, parked) {
  const scale = highlighted ? 1.25 : 1;
  const [w, h] = [Math.round(31 * scale), Math.round(38 * scale)];
  const ring = highlighted
    ? `<path d="${PIN_PATH}" fill="none" stroke="white" stroke-width="6"/><path d="${PIN_PATH}" fill="${color}" stroke="#1a1a18" stroke-width="2.5"/>`
    : `<path d="${PIN_PATH}" fill="${color}" stroke="white" stroke-width="2"/>`;
  const svg = `<svg width="${w}" height="${h}" viewBox="-3 -3 34 42" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    ${ring}
    <circle cx="14" cy="14" r="8.5" fill="${parked ? PARKED : 'white'}"/>
    <text x="14" y="18.6" text-anchor="middle" font-family="Arial, sans-serif" font-size="12.5" font-weight="700" fill="${parked ? 'white' : '#1a1a18'}">P</text>
  </svg>`;
  return L.divIcon({
    html: svg,
    className: `pin${highlighted ? ' pin-selected' : ''}${parked ? ' pin-parked' : ''}`,
    iconSize: [w, h],
    iconAnchor: [w / 2, Math.round((h * 39) / 42)], // la punta del pin (y = 36 en el viewBox)
    popupAnchor: [0, -h],
  });
}

// Marcadores creados directamente con Leaflet: miles de componentes React por
// marcador bloquean la página, y solo uno de ellos tiene el popup abierto a la vez.
// Memorizado: el mapa se vuelve a pintar en cada cuadro de la reproducción y esta capa
// solo cambia con sus propios datos.
export default memo(ParkingLayer);

// `following`: el mapa sigue a una unidad; el popup no debe moverlo hacia la parada.
function ParkingLayer({ parkings, unitColors, highlightId, onMarkerClick, parkedIds = NO_IDS, following = false }) {
  const map = useMap();
  const [popupId, setPopupId] = useState(null);
  const markersRef = useRef(new Map());
  const groupRef = useRef(null);
  // Pines rojos fuera de los grupos: deben verse aunque el mapa esté alejado
  const parkedLayerRef = useRef(null);
  const highlightRef = useRef(highlightId);
  const parkedRef = useRef(parkedIds);
  const onClickRef = useRef(onMarkerClick);
  onClickRef.current = onMarkerClick;

  const clustered = parkings.length >= CLUSTER_MIN_MARKERS;

  useEffect(() => {
    const group = clustered
      ? L.markerClusterGroup({
          chunkedLoading: true,
          maxClusterRadius: 45,
          disableClusteringAtZoom: 17,
          showCoverageOnHover: false,
        })
      : L.featureGroup();

    const byId = new Map();
    const markers = parkings.map((p) => {
      const color = unitColors[p.unit_id] || NEUTRAL;
      const marker = L.marker([p.latitude, p.longitude], {
        icon: getPinIcon(color, highlightRef.current === p.id, parkedRef.current.has(p.id)),
        title: `Estacionamiento de ${p.unit_name || p.unit_id}`,
      });
      marker.parkingColor = color;
      marker.on('click', () => onClickRef.current?.(p.id));
      byId.set(p.id, marker);
      return marker;
    });

    const parkedLayer = L.layerGroup();
    const free = clustered ? markers.filter((m, i) => !parkedRef.current.has(parkings[i].id)) : markers;
    if (clustered) {
      group.addLayers(free);
      markers.forEach((m, i) => { if (parkedRef.current.has(parkings[i].id)) parkedLayer.addLayer(m); });
    } else {
      markers.forEach((marker) => group.addLayer(marker));
    }
    group.addTo(map);
    parkedLayer.addTo(map);

    markersRef.current = byId;
    groupRef.current = group;
    parkedLayerRef.current = parkedLayer;
    return () => {
      map.removeLayer(group);
      map.removeLayer(parkedLayer);
    };
  }, [map, parkings, unitColors, clustered]);

  // Durante la reproducción, el pin donde está parada la unidad se pinta de rojo
  useEffect(() => {
    const previous = parkedRef.current;
    parkedRef.current = parkedIds;
    for (const id of new Set([...previous, ...parkedIds])) {
      const marker = markersRef.current.get(id);
      if (!marker || previous.has(id) === parkedIds.has(id)) continue;
      marker.setIcon(getPinIcon(marker.parkingColor, highlightRef.current === id, parkedIds.has(id)));
      marker.setZIndexOffset(parkedIds.has(id) ? 500 : 0);
      const group = groupRef.current;
      if (!group?.zoomToShowLayer) continue;
      if (parkedIds.has(id)) {
        group.removeLayer(marker);
        parkedLayerRef.current.addLayer(marker);
      } else {
        parkedLayerRef.current.removeLayer(marker);
        group.addLayer(marker);
      }
    }
  }, [parkedIds]);

  // Seleccionar un registro, desde la lista o el mapa, lo centra y muestra sus detalles
  useEffect(() => {
    const previous = markersRef.current.get(highlightRef.current);
    if (previous) previous.setIcon(getPinIcon(previous.parkingColor, false, parkedRef.current.has(highlightRef.current)));
    highlightRef.current = highlightId;

    const marker = markersRef.current.get(highlightId);
    if (!marker) {
      setPopupId(null);
      return undefined;
    }
    marker.setIcon(getPinIcon(marker.parkingColor, true, parkedRef.current.has(highlightId)));

    const showPopup = () => setPopupId(highlightId);
    // Dentro de un grupo el pin no existe en el mapa hasta acercarse lo suficiente
    const group = groupRef.current;
    if (group?.zoomToShowLayer && group.hasLayer(marker)) {
      // Si el grupo avisa antes de que el mapa termine de acercarse, a veces al terminar su
      // animación deja sin dibujar el pin y sus vecinos: se vuelve a calcular lo visible
      const redraw = () => {
        if (!map.hasLayer(marker) && group.hasLayer(marker) && !group._inZoomAnimation) group._moveEnd();
      };
      group.zoomToShowLayer(marker, () => {
        showPopup();
        group.once('animationend', redraw);
      });
      return () => { group.off('animationend', redraw); };
    }
    // El popup espera a que termine el vuelo: su ajuste automático lo interrumpiría
    map.once('moveend', showPopup);
    map.flyTo(marker.getLatLng(), Math.max(map.getZoom(), 15), { duration: 0.7 });
    return () => { map.off('moveend', showPopup); };
  }, [highlightId, map]);

  const popupParking = popupId ? parkings.find((p) => p.id === popupId) : null;
  if (!popupParking) return null;

  return (
    <ParkingPopup
      key={`${popupParking.id}-${following}`}
      parking={popupParking}
      place={placeLabel(popupParking, knownPlaces(parkings))}
      autoPan={!following}
      color={unitColors[popupParking.unit_id] || NEUTRAL}
      onClose={() => {
        // Cerrar el popup también quita la selección, para poder volver a abrirlo con un clic
        if (highlightRef.current === popupParking.id) onClickRef.current?.(popupParking.id);
      }}
    />
  );
}

function ParkingPopup({ parking: p, place, color, autoPan, onClose }) {
  // Una posición nueva en cada render hace que react-leaflet cierre y vuelva a abrir
  // el popup, y al abrirse mueve el mapa hacia él: peleaba con el seguimiento.
  const position = useMemo(() => [p.latitude, p.longitude], [p.latitude, p.longitude]);
  return (
    <Popup position={position} offset={[0, -46]} autoPan={autoPan} eventHandlers={{ remove: onClose }}>
      <div className="popup-head">
        <span className="dot" style={{ background: color }} />
        <span>{p.unit_name || p.unit_id}</span>
      </div>
      <div className="popup-body">
        <Row label="Unidad" value={p.unit_id} />
        <Row label="Tiempo estacionado" value={formatDuration(p.parking_duration) ?? '—'} />
        <Row label="Inicio" value={formatDateTime(p.parking_start)} />
        {place && <Row label={p.address ? 'Sucursal' : 'Lugar'} value={place} />}
        {p.notes && <Row label="Notas" value={p.notes} />}
        <Row label="Coordenadas" value={<span className="coords">{p.latitude.toFixed(5)}, {p.longitude.toFixed(5)}</span>} />
      </div>
    </Popup>
  );
}

function Row({ label, value }) {
  return (
    <div className="popup-row">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
