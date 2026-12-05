export function formatDuration(minutes) {
  if (!minutes) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}min`;
}

// 04 jun 2026, 12:11
export function formatDateTimeShort(iso) {
  if (!iso) return null;
  return new Date(iso).toLocaleString('es-MX', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

// 04/06/2026, 12:11
export function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('es-MX', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
}

// Fechas sin hora (YYYY-MM-DD): se fija el mediodía para que la zona horaria no cambie el día
export function formatDay(isoDate) {
  if (!isoDate) return '—';
  return new Date(isoDate + 'T12:00:00').toLocaleDateString('es-MX', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

// Lapso de un recorrido. Un día: "20 oct 2026 · 06:00–17:50". Varios: "26 oct → 10 nov 2026 · 16 días"
export function formatSpan(start, end) {
  const a = new Date(start), b = new Date(end);
  const time = (d) => d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const day = (d, year) => d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', ...(year && { year: 'numeric' }) });
  if (a.toDateString() === b.toDateString()) return `${day(a, true)} · ${time(a)}–${time(b)}`;
  const days = Math.round((new Date(b).setHours(12, 0, 0, 0) - new Date(a).setHours(12, 0, 0, 0)) / 86400000) + 1;
  return `${day(a, a.getFullYear() !== b.getFullYear())} → ${day(b, true)} · ${days} días`;
}

export function plural(count, singular, pluralForm = `${singular}s`) {
  return count === 1 ? singular : pluralForm;
}
