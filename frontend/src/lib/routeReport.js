import { formatDayRange, formatSpan, plural } from './format';
import { localDateKey } from './parkingGroups';
import { summarizeTrack } from './trackSummary';

// Modelo común del reporte de recorridos: lo usan la página, el enlace compartido y el PDF.
// Un capítulo por recorrido, ordenados por unidad y luego por fecha.
export function buildChapters(tracks, parkings) {
  return tracks
    .map((track) => ({ summary: summarizeTrack(track, parkings), points: track.points || [] }))
    .sort((a, b) => a.summary.unitId.localeCompare(b.summary.unitId, 'es', { numeric: true })
      || a.summary.start - b.summary.start);
}

export function reportTotals(chapters) {
  const units = new Set(chapters.map((c) => c.summary.unitId));
  return {
    units: units.size,
    tracks: chapters.length,
    km: chapters.reduce((sum, c) => sum + c.summary.distanceKm, 0),
    stops: chapters.reduce((sum, c) => sum + c.summary.stops.length, 0),
    parkedMinutes: chapters.reduce((sum, c) => sum + c.summary.parkedMinutes, 0),
  };
}

// Periodo que cubre el reporte: el pedido, o el de los recorridos que trae
export function reportPeriod(chapters, from, to) {
  if (from || to) return formatDayRange(from || to, to || from);
  if (chapters.length === 0) return '';
  const start = Math.min(...chapters.map((c) => c.summary.start.getTime()));
  const end = Math.max(...chapters.map((c) => c.summary.end.getTime()));
  return formatDayRange(localDateKey(new Date(start)), localDateKey(new Date(end)));
}

export function totalsLine(t) {
  const km = t.km.toLocaleString('es-MX', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  return `${t.units} ${plural(t.units, 'unidad', 'unidades')} · ${t.tracks} ${plural(t.tracks, 'recorrido')} · ${km} km`;
}

// La parada donde estuvo más tiempo, solo si es una sola: con empates no se marca ninguna
export function longestStop(s) {
  if (s.stops.length < 2 || !s.longestStop) return null;
  const ties = s.stops.filter((stop) => stop.minutes === s.longestStop.minutes).length;
  return ties === 1 ? s.longestStop : null;
}

// La jornada como una sola línea: tramos en marcha y paradas, en proporción al tiempo.
// `from`/`to` van de 0 a 1 sobre el lapso del recorrido.
export function dayStrip(s) {
  const t0 = s.start.getTime();
  const span = Math.max(1, s.end.getTime() - t0);
  const at = (d) => Math.min(1, Math.max(0, (d.getTime() - t0) / span));
  const segments = [];
  let cursor = 0;
  for (const stop of s.stops) {
    const a = at(stop.arrival), b = at(stop.departure);
    if (a > cursor) segments.push({ kind: 'moving', from: cursor, to: a });
    if (b > a) segments.push({ kind: 'stop', from: a, to: b, stop });
    cursor = Math.max(cursor, b);
  }
  if (cursor < 1) segments.push({ kind: 'moving', from: cursor, to: 1 });
  return segments;
}

export const chapterTitle = (s) => (s.unitName ? `${s.unitId} · ${s.unitName}` : s.unitId);
export const chapterSpan = (s) => formatSpan(s.start, s.end);
export const chapterAnchor = (s) => `recorrido-${s.id}`;

// Semanas (lunes a domingo) que tienen recorridos, de la más reciente a la más antigua
export function tracksByWeek(tracks) {
  const weeks = new Map();
  for (const t of tracks) {
    const day = new Date(localDateKey(t.start) + 'T12:00:00');
    const monday = new Date(day);
    monday.setDate(day.getDate() - ((day.getDay() + 6) % 7));
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const from = localDateKey(monday);
    if (!weeks.has(from)) weeks.set(from, { from, to: localDateKey(sunday), tracks: [] });
    weeks.get(from).tracks.push(t);
  }
  return [...weeks.values()].sort((a, b) => b.from.localeCompare(a.from));
}

// Google Maps acepta pocas paradas intermedias en un enlace de ruta: si hay más, se
// quedan las de más tiempo, en el orden en que se hicieron
const MAX_WAYPOINTS = 9;
export function routeUrl(points, stops) {
  const at = (lat, lng) => `${+lat.toFixed(6)},${+lng.toFixed(6)}`;
  const located = stops.filter((st) => Number.isFinite(st.latitude) && Number.isFinite(st.longitude));
  const kept = located.length > MAX_WAYPOINTS
    ? [...located].sort((a, b) => b.minutes - a.minutes).slice(0, MAX_WAYPOINTS).sort((a, b) => a.index - b.index)
    : located;
  const first = points[0];
  const last = points[points.length - 1];
  const origin = first ? at(first.lat, first.lng) : kept.length ? at(kept[0].latitude, kept[0].longitude) : null;
  const destination = last ? at(last.lat, last.lng) : kept.length ? at(kept.at(-1).latitude, kept.at(-1).longitude) : null;
  if (!origin || !destination) return null;
  const params = new URLSearchParams({ api: '1', origin, destination, travelmode: 'driving' });
  if (kept.length) params.set('waypoints', kept.map((st) => at(st.latitude, st.longitude)).join('|'));
  return `https://www.google.com/maps/dir/?${params}`;
}
