// Un solo formato en toda la app:
//   días       "20 oct 2026"   (sin cero a la izquierda, mes abreviado en minúsculas)
//   horas      "06:00"         (24 h, sin segundos; solo el reloj del reproductor los usa)
//   fecha+hora "20 oct 2026, 06:00"
//   duraciones "45 min", "1 h 5 min", "3 d 4 h"
const LOCALE = 'es-MX';

const dayOf = (d, withYear = true) =>
  d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', ...(withYear && { year: 'numeric' }) });
const timeOf = (d) => d.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export function formatMinutes(minutes) {
  if (!minutes) return '0 min';
  // Más de un día: "15 d 2 h" se lee mejor que "362 h 35 min"
  if (minutes >= 24 * 60) {
    const hours = Math.round(minutes / 60);
    const d = Math.floor(hours / 24);
    const h = hours % 24;
    return h === 0 ? `${d} d` : `${d} d ${h} h`;
  }
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

// Igual que formatMinutes, pero null cuando no hay dato (para mostrar "—")
export function formatDuration(minutes) {
  return minutes ? formatMinutes(minutes) : null;
}

// 20 oct 2026, 06:00
export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${dayOf(d)}, ${timeOf(d)}`;
}

// 06:00
export function formatTime(iso) {
  return timeOf(new Date(iso));
}

// 20 oct 2026, a partir de una fecha con hora
export function formatDate(date) {
  return dayOf(new Date(date));
}

// Fechas sin hora (YYYY-MM-DD): se fija el mediodía para que la zona horaria no cambie el día
const noon = (isoDate) => new Date(isoDate.slice(0, 10) + 'T12:00:00');

export function formatDay(isoDate) {
  if (!isoDate) return '—';
  return dayOf(noon(isoDate));
}

// 25 may (ejes de gráficas y listas donde el año se sobreentiende)
export function formatDayShort(isoDate) {
  return isoDate ? dayOf(noon(isoDate), false) : '—';
}

// Rango de días: "25–30 may 2026", "28 abr – 3 may 2026", "29 dic 2025 – 4 ene 2026"
export function formatDayRange(fromIso, toIso) {
  if (!fromIso) return '—';
  if (!toIso || fromIso.slice(0, 10) === toIso.slice(0, 10)) return formatDay(fromIso);
  const a = noon(fromIso), b = noon(toIso);
  if (a.getFullYear() !== b.getFullYear()) return `${dayOf(a)} – ${dayOf(b)}`;
  if (a.getMonth() !== b.getMonth()) return `${dayOf(a, false)} – ${dayOf(b)}`;
  return `${a.getDate()}–${dayOf(b)}`;
}

// Lapso de un recorrido. Un día: "20 oct 2026 · 06:00–17:50". Varios: "26 oct → 10 nov 2026 · 16 días"
export function formatSpan(start, end) {
  const a = new Date(start), b = new Date(end);
  if (a.toDateString() === b.toDateString()) return `${dayOf(a)} · ${timeOf(a)}–${timeOf(b)}`;
  const days = Math.round((new Date(b).setHours(12, 0, 0, 0) - new Date(a).setHours(12, 0, 0, 0)) / 86400000) + 1;
  return `${dayOf(a, a.getFullYear() !== b.getFullYear())} → ${dayOf(b)} · ${days} días`;
}

export function plural(count, singular, pluralForm = `${singular}s`) {
  return count === 1 ? singular : pluralForm;
}
