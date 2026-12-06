// Un lugar se entiende mejor que unas coordenadas: «a 300 m de DIXON».
// Los lugares conocidos son las sucursales de los estacionamientos que traen una.
import { distanceKm, formatKm } from './trackSummary';

const MAX_KM = 5;      // Más lejos que esto ya no ayuda a ubicarse
const AT_PLACE_M = 150; // Tan cerca que se considera en la sucursal

const cache = new WeakMap();

// Centro de cada sucursal: promedio de sus estacionamientos
export function knownPlaces(parkings) {
  if (cache.has(parkings)) return cache.get(parkings);
  const sums = new Map();
  for (const p of parkings) {
    const name = p.address?.trim();
    if (!name || !Number.isFinite(p.latitude) || !Number.isFinite(p.longitude)) continue;
    const s = sums.get(name) || { lat: 0, lng: 0, n: 0 };
    s.lat += p.latitude; s.lng += p.longitude; s.n += 1;
    sums.set(name, s);
  }
  const places = [...sums].map(([name, s]) => ({ name, lat: s.lat / s.n, lng: s.lng / s.n }));
  cache.set(parkings, places);
  return places;
}

export function nearestPlace(latitude, longitude, places) {
  let best = null;
  for (const place of places) {
    const km = distanceKm({ lat: latitude, lng: longitude }, place);
    if (km <= MAX_KM && (!best || km < best.km)) best = { name: place.name, km };
  }
  return best;
}

function formatDistance(km) {
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`;
  return formatKm(km);
}

// Texto para quien lee: la sucursal registrada o la más cercana; null si no hay ninguna cerca
export function placeLabel(item, places) {
  if (item.address) return item.address;
  const near = nearestPlace(item.latitude, item.longitude, places);
  if (!near) return null;
  return near.km * 1000 <= AT_PLACE_M ? `En ${near.name}` : `A ${formatDistance(near.km)} de ${near.name}`;
}
