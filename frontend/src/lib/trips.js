// Viajes de un recorrido: una volqueta que va y vuelve varias veces por la misma calle
// deja un solo trazo en el mapa. Aquí se cuentan esas idas y vueltas.
//
// - Las paradas cercanas (o de la misma sucursal) son un mismo «lugar».
// - La base es el lugar que más se repite, contando dónde empezó el día; en empate gana
//   donde empezó y luego el primero que visitó. Si ningún lugar se repite, el recorrido
//   fue de ida y no hay viajes que contar.
// - Un viaje va de una salida de la base a la siguiente vez que vuelve a ella, con las
//   paradas que hizo en medio. Lo que pasó antes de llegar por primera vez a la base no
//   es un viaje. Si el día termina fuera de la base, el último viaje queda «sin regreso».
import { plural } from './format';
import { distanceKm, routeKm } from './trackSummary';

const SAME_PLACE_KM = 0.2;

const located = (x) => Number.isFinite(x?.latitude) && Number.isFinite(x?.longitude);
const letter = (i) => String.fromCharCode(65 + (i % 26)) + (i >= 26 ? Math.floor(i / 26) : '');

function findPlace(places, { lat, lng, address }) {
  const name = address?.trim();
  return places.find((p) => (name && p.address === name) || distanceKm(p, { lat, lng }) <= SAME_PLACE_KM) || null;
}

// Kilómetros entre dos momentos: los puntos GPS de en medio más el último de antes y el
// primero de después, para no perder el tramo hasta la primera lectura
function kmBetween(points, from, to) {
  const a = from.getTime(), b = to.getTime();
  const times = points.map((p) => new Date(p.t).getTime());
  let i = times.findIndex((t) => t >= a);
  if (i === -1) return 0;
  if (i > 0 && times[i] > a) i -= 1;
  let j = i;
  while (j + 1 < points.length && times[j] < b) j += 1;
  return routeKm(points.slice(i, j + 1));
}

export function findTrips({ stops, points = [], start, end }) {
  const places = [];
  const placeOf = new Map();
  for (const stop of stops) {
    if (!located(stop)) continue;
    let place = findPlace(places, { lat: stop.latitude, lng: stop.longitude, address: stop.address });
    if (!place) {
      place = { key: places.length, lat: stop.latitude, lng: stop.longitude, address: stop.address?.trim() || null, name: stop.address?.trim() || stop.place || null, visits: 0 };
      places.push(place);
    }
    place.visits += 1;
    placeOf.set(stop.id, place);
  }
  places.forEach((p, i) => { if (!p.name) p.name = `Lugar ${letter(i)}`; });

  const first = points[0], last = points[points.length - 1];
  const startPlace = first ? findPlace(places, { lat: first.lat, lng: first.lng }) : null;
  const endPlace = last ? findPlace(places, { lat: last.lat, lng: last.lng }) : null;
  const count = (p) => p.visits + (p === startPlace ? 1 : 0);

  let base = null;
  for (const p of places) {
    if (count(p) < 2) continue;
    if (!base || count(p) > count(base) || (count(p) === count(base) && p === startPlace)) base = p;
  }
  if (!base) return null;

  const trips = [];
  let current = startPlace === base ? { depart: start, stops: [] } : null;
  for (const stop of stops) {
    if (placeOf.get(stop.id) === base) {
      if (current?.stops.length) trips.push({ ...current, back: stop.arrival, returned: true });
      // Dos paradas seguidas en la base (se movió dentro del patio) no son un viaje
      current = { depart: stop.departure, stops: [] };
    } else if (current) {
      current.stops.push(stop);
    }
  }
  if (current?.stops.length) trips.push({ ...current, back: end, returned: endPlace === base });
  if (trips.length === 0) return null;

  const baseStops = new Set(stops.filter((s) => placeOf.get(s.id) === base).map((s) => s.id));
  const result = trips.map((t, i) => {
    const destinations = [];
    for (const stop of t.stops) {
      const name = placeOf.get(stop.id)?.name || stop.place || `Parada ${stop.index}`;
      if (destinations.at(-1) !== name) destinations.push(name);
    }
    return {
      n: i + 1,
      depart: t.depart,
      back: t.back,
      returned: t.returned,
      stops: t.stops,
      destinations,
      minutes: Math.max(0, Math.round((t.back - t.depart) / 60000)),
      km: kmBetween(points, t.depart, t.back),
    };
  });

  return { base: base.name, baseStops, trips: result };
}

// Un lugar dentro de una frase: «A 300 m de DIXON» → «un punto a 300 m de DIXON»,
// «En DIXON» → «DIXON»; los nombres de sucursal quedan igual
function inProse(name) {
  if (/^A \d/.test(name)) return `un punto a${name.slice(1)}`;
  if (name.startsWith('En ')) return name.slice(3);
  return name;
}

// «4 viajes desde Bodega hasta Obra San Pedro»: el destino solo si todos los viajes fueron al mismo
export function tripsHeadline(t) {
  const n = t.trips.length;
  const targets = new Set(t.trips.map((trip) => trip.destinations.map(inProse).join(' → ')));
  const to = targets.size === 1 ? ` hasta ${[...targets][0]}` : '';
  return `${n} ${plural(n, 'viaje')} desde ${inProse(t.base)}${to}`;
}

// «Volvió a la base las 4 veces» o «volvió 3 de 4 veces»: el último viaje puede quedar abierto
export function tripsReturnedLine(t) {
  const back = t.trips.filter((trip) => trip.returned).length;
  const n = t.trips.length;
  if (back === n) return n === 1 ? 'Volvió a la base.' : `Volvió a la base las ${n} veces.`;
  return `Volvió a la base ${back} de ${n} veces.`;
}

// «Parada 3» o «Paradas 3 a 5»
export const tripStopsLabel = (trip) => (trip.stops.length === 1
  ? `Parada ${trip.stops[0].index}`
  : `Paradas ${trip.stops[0].index} a ${trip.stops.at(-1).index}`);
