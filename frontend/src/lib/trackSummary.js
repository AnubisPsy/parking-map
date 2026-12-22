// Condensado de un recorrido GPS: cuánto duró, cuánto recorrió y dónde se detuvo.
// Lo usan la página de recorridos y la exportación a Excel, para que digan lo mismo.

import { knownPlaces, placeLabel } from './places';
import { findTrips } from './trips';

export function distanceKm(a, b) {
  const R = 6371;
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const minutesBetween = (from, to) => Math.max(0, Math.round((to - from) / 60000));

// Más de una hora sin puntos GPS y sin parada registrada: el equipo estuvo apagado o sin señal.
// Ese tiempo no es movimiento ni parada, así que no cuenta en la duración del recorrido.
const GAP_MS = 60 * 60000;

// Partes de [from, to] que no tapa ninguna parada (las paradas no se enciman y van ordenadas)
function uncovered(from, to, stops) {
  const parts = [];
  let cursor = from;
  for (const s of stops) {
    const a = s.arrival.getTime(), b = s.departure.getTime();
    if (b <= cursor || a >= to) continue;
    if (a > cursor) parts.push([cursor, a]);
    cursor = Math.max(cursor, b);
  }
  if (cursor < to) parts.push([cursor, to]);
  return parts;
}

function signalGaps(points, stops) {
  const gaps = [];
  for (let i = 1; i < points.length; i++) {
    const from = new Date(points[i - 1].t).getTime();
    const to = new Date(points[i].t).getTime();
    if (to - from > GAP_MS) gaps.push(...uncovered(from, to, stops));
  }
  return gaps;
}

// Minutos de [from, to] que caen en huecos sin señal
function gapMinutes(gaps, from, to) {
  let ms = 0;
  for (const [a, b] of gaps) ms += Math.max(0, Math.min(b, to) - Math.max(a, from));
  return Math.round(ms / 60000);
}

// Kilómetros recorridos siguiendo los puntos GPS en orden
export function routeKm(points) {
  let km = 0;
  for (let i = 1; i < points.length; i++) km += distanceKm(points[i - 1], points[i]);
  return km;
}

export const googleMapsUrl = (lat, lng) => `https://www.google.com/maps?q=${lat},${lng}`;

// `parkings` son todos los estacionamientos: las paradas del recorrido son las que se
// importaron con él (`track_id`).
export function summarizeTrack(track, parkings) {
  const places = knownPlaces(parkings);
  const start = new Date(track.start);
  const end = new Date(track.end);

  const distance = routeKm(track.points);

  const stops = parkings
    .filter((p) => p.track_id === track.id && p.parking_start)
    .sort((a, b) => new Date(a.parking_start) - new Date(b.parking_start))
    .map((p) => {
      const arrival = new Date(p.parking_start);
      const minutes = p.parking_duration || 0;
      return {
        id: p.id,
        arrival,
        departure: new Date(arrival.getTime() + minutes * 60000),
        minutes,
        address: p.address,
        place: placeLabel(p, places),
        latitude: p.latitude,
        longitude: p.longitude,
      };
    });

  const gaps = signalGaps(track.points, stops);

  // Tiempo de traslado desde que salió de la parada anterior, o desde el inicio del recorrido
  stops.forEach((stop, i) => {
    stop.index = i + 1;
    const from = i === 0 ? start : stops[i - 1].departure;
    stop.travelMinutes = Math.max(0, minutesBetween(from, stop.arrival) - gapMinutes(gaps, from.getTime(), stop.arrival.getTime()));
  });

  const offMinutes = gapMinutes(gaps, start.getTime(), end.getTime());
  const totalMinutes = Math.max(0, minutesBetween(start, end) - offMinutes);
  const parkedMinutes = stops.reduce((sum, s) => sum + s.minutes, 0);

  // Idas y vueltas a la base; null si el recorrido fue de ida
  const trips = findTrips({
    stops, points: track.points || [], start, end,
    nameAt: (latitude, longitude) => placeLabel({ latitude, longitude }, places),
    branches: places,
  });
  for (const stop of stops) {
    stop.atBase = trips?.baseStops.has(stop.id) || false;
    stop.trip = trips?.trips.find((t) => t.stops.includes(stop))?.n ?? null;
  }

  return {
    id: track.id,
    unitId: track.unit_id,
    unitName: track.unit_name,
    address: track.address,
    start,
    end,
    totalMinutes,
    offMinutes,
    parkedMinutes,
    movingMinutes: Math.max(0, totalMinutes - parkedMinutes),
    distanceKm: distance,
    stops,
    longestStop: stops.reduce((best, s) => (!best || s.minutes > best.minutes ? s : best), null),
    // Los puntos GPS, para dibujar la ruta en los reportes (referencia, no copia)
    points: track.points || [],
    trips,
  };
}

export function formatClock(date) {
  return date.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false });
}

// Fecha numérica para el Excel (la pantalla usa formatDate de ./format)
export function formatDate(date) {
  return date.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

// Excel y pantalla usan las mismas duraciones
export { formatMinutes } from './format';

export const formatKm = (km) => `${km.toLocaleString('es-MX', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} km`;
