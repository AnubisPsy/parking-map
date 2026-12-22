// Viajes de un recorrido: una volqueta que va y vuelve varias veces por la misma calle
// deja un solo trazo en el mapa. Aquí se cuentan esas idas y vueltas.
//
// - Con GPS frecuente, la base es la sucursal registrada a la que el GPS llega más veces
//   (al menos dos). Si no vuelve a ninguna, el lugar de las paradas, o donde empezó o
//   terminó el día, al que más vuelve. Un viaje es cada vez que la unidad se aleja más de 500 m de la base y
//   vuelve a menos de 250 m, aunque no haya paradas registradas en medio.
// - Con GPS escaso (lecturas cada varios minutos) se cuentan las paradas: la base es el
//   lugar de las paradas que más se repite, contando dónde empezó el día, y un viaje va
//   de una salida de la base a la siguiente parada en ella.
// - Lo que pasó antes de llegar por primera vez a la base no es un viaje. Si el día
//   termina fuera de la base, el último viaje queda «sin regreso».
import { plural } from './format';
import { distanceKm, routeKm } from './trackSummary';

const SAME_PLACE_KM = 0.2;
const AWAY_KM = 0.5;   // más lejos que esto, ya salió de la base
const BACK_KM = 0.25;  // más cerca que esto, ya volvió
const MIN_TRIP_MIN = 5; // salidas más cortas son ruido del GPS o maniobras
const DWELL_KM = 0.1;   // quieto en un radio de 100 m...
const DWELL_MIN = 5;    // ...al menos 5 minutos: ahí se detuvo
const DENSE_GPS_MIN = 5; // lecturas cada 5 min o menos: el GPS alcanza para ver las vueltas
const START_NAME = 'Punto de salida';
const END_NAME = 'Punto de llegada';

const located = (x) => Number.isFinite(x?.latitude) && Number.isFinite(x?.longitude);
const letter = (i) => String.fromCharCode(65 + (i % 26)) + (i >= 26 ? Math.floor(i / 26) : '');
const time = (p) => new Date(p.t).getTime();

function findPlace(places, { lat, lng, address }) {
  const name = address?.trim();
  return places.find((p) => (name && p.address === name) || distanceKm(p, { lat, lng }) <= SAME_PLACE_KM) || null;
}

// Kilómetros entre dos momentos: los puntos GPS de en medio más el último de antes y el
// primero de después, para no perder el tramo hasta la primera lectura
function kmBetween(points, from, to) {
  const a = from.getTime(), b = to.getTime();
  const times = points.map(time);
  let i = times.findIndex((t) => t >= a);
  if (i === -1) return 0;
  if (i > 0 && times[i] > a) i -= 1;
  let j = i;
  while (j + 1 < points.length && times[j] < b) j += 1;
  return routeKm(points.slice(i, j + 1));
}

// Lugares de las paradas: las cercanas o de la misma sucursal son uno solo
function stopPlaces(stops) {
  const places = [];
  const placeOf = new Map();
  for (const stop of stops) {
    if (!located(stop)) continue;
    let place = findPlace(places, { lat: stop.latitude, lng: stop.longitude, address: stop.address });
    if (!place) {
      place = { lat: stop.latitude, lng: stop.longitude, address: stop.address?.trim() || null, name: stop.address?.trim() || stop.place || null, visits: 0 };
      places.push(place);
    }
    place.visits += 1;
    placeOf.set(stop.id, place);
  }
  places.forEach((p, i) => { if (!p.name) p.name = `Lugar ${letter(i)}`; });
  return { places, placeOf };
}

function medianGapMin(points) {
  if (points.length < 10) return Infinity;
  const gaps = points.slice(1).map((p, i) => (time(p) - time(points[i])) / 60000).sort((a, b) => a - b);
  return gaps[gaps.length >> 1];
}

// Cuántas veces llega el GPS a un lugar: entrar a menos de BACK_KM cuenta solo si antes
// se alejó más de AWAY_KM (estar ahí al empezar cuenta como una)
function gpsVisits(points, place) {
  let visits = 0;
  let armed = true;
  for (const p of points) {
    const km = distanceKm(place, p);
    if (km <= BACK_KM) {
      if (armed) { visits += 1; armed = false; }
    } else if (km > AWAY_KM) armed = true;
  }
  return visits;
}

// El candidato con más llegadas (dos o más); en empate gana el primero de la lista
function gpsBase(points, candidates) {
  let best = null;
  for (const c of candidates) {
    const visits = gpsVisits(points, c);
    if (visits >= 2 && (!best || visits > best.visits)) best = { ...c, visits };
  }
  return best;
}

// Salidas y regresos según el GPS: se aleja más de AWAY_KM y vuelve a menos de BACK_KM
function tripsFromGps(points, base) {
  const trips = [];
  let lastAtBase = -1;
  let out = null; // índice del último punto en la base antes de salir
  let far = 0;    // puntos lejos en esta salida
  points.forEach((p, i) => {
    const km = distanceKm(base, p);
    if (km <= BACK_KM) {
      if (out !== null) trips.push({ from: out, to: i, returned: true, far });
      out = null;
      lastAtBase = i;
    } else if (km > AWAY_KM && lastAtBase !== -1) {
      if (out === null) { out = lastAtBase; far = 0; }
      far += 1;
    }
  });
  if (out !== null) trips.push({ from: out, to: points.length - 1, returned: false, far });
  return trips
    // Un salto suelto del GPS no es un viaje
    .filter((t) => t.far >= 2 && (time(points[t.to]) - time(points[t.from])) / 60000 >= MIN_TRIP_MIN)
    .map((t) => ({ depart: new Date(time(points[t.from])), back: new Date(time(points[t.to])), returned: t.returned, from: t.from, to: t.to }));
}

// Dónde se quedó quieto durante el viaje (sin paradas registradas): grupos de puntos en
// un radio de 100 m durante 5 minutos o más, fuera de la base
function dwellSpots(points, from, to, base) {
  const spots = [];
  let i = from;
  while (i <= to) {
    let j = i;
    while (j + 1 <= to && distanceKm(points[i], points[j + 1]) <= DWELL_KM) j += 1;
    if ((time(points[j]) - time(points[i])) / 60000 >= DWELL_MIN && distanceKm(base, points[i]) > BACK_KM) spots.push(points[i]);
    i = j + 1;
  }
  return spots;
}

function farthest(points, from, to, base) {
  let best = points[from];
  for (let i = from; i <= to; i += 1) if (distanceKm(base, points[i]) > distanceKm(base, best)) best = points[i];
  return best;
}

// `nameAt(lat, lng)` pone nombre a un punto suelto del GPS (la sucursal más cercana);
// `branches` son las sucursales registradas ({ name, lat, lng }), candidatas a base
export function findTrips({ stops, points = [], start, end, nameAt = () => null, branches = [] }) {
  const { places, placeOf } = stopPlaces(stops);
  const first = points[0], last = points[points.length - 1];
  const startPlace = first ? findPlace(places, { lat: first.lat, lng: first.lng }) : null;
  const count = (p) => p.visits + (p === startPlace ? 1 : 0);

  let basePlace = null;
  for (const p of places) {
    if (count(p) < 2) continue;
    if (!basePlace || count(p) > count(basePlace) || (count(p) === count(basePlace) && p === startPlace)) basePlace = p;
  }

  const dense = medianGapMin(points) <= DENSE_GPS_MIN;
  const base = dense
    ? gpsBase(points, branches.map((b) => ({ lat: b.lat, lng: b.lng, name: b.name }))) || gpsBase(points, [
      ...places.map((p) => ({ lat: p.lat, lng: p.lng, name: p.name })),
      { lat: last.lat, lng: last.lng, name: nameAt(last.lat, last.lng) || END_NAME },
      { lat: first.lat, lng: first.lng, name: nameAt(first.lat, first.lng) || START_NAME },
    ])
    : basePlace && { lat: basePlace.lat, lng: basePlace.lng, name: basePlace.name };
  if (!base) return null;
  const atBase = (stop) => located(stop) && distanceKm(base, { lat: stop.latitude, lng: stop.longitude }) <= BACK_KM;

  let trips = [];
  if (dense) {
    trips = tripsFromGps(points, base).map((t) => ({
      ...t,
      stops: stops.filter((s) => !atBase(s) && s.arrival >= t.depart && s.arrival <= t.back),
    }));
  } else {
    // GPS escaso: las paradas en la base marcan cada regreso
    const endPlace = last ? findPlace(places, { lat: last.lat, lng: last.lng }) : null;
    let current = startPlace === basePlace ? { depart: start, stops: [] } : null;
    for (const stop of stops) {
      if (placeOf.get(stop.id) === basePlace) {
        if (current?.stops.length) trips.push({ ...current, back: stop.arrival, returned: true });
        // Dos paradas seguidas en la base (se movió dentro del patio) no son un viaje
        current = { depart: stop.departure, stops: [] };
      } else if (current) {
        current.stops.push(stop);
      }
    }
    if (current?.stops.length) trips.push({ ...current, back: end, returned: endPlace === basePlace });
  }
  if (trips.length === 0) return null;

  const name = (lat, lng) => findPlace(places, { lat, lng })?.name || nameAt(lat, lng);
  const result = trips.map((t, i) => {
    let names;
    if (t.stops.length) names = t.stops.map((stop) => placeOf.get(stop.id)?.name || stop.place || `Parada ${stop.index}`);
    else if (t.from !== undefined) {
      const spots = dwellSpots(points, t.from, t.to, base);
      const far = farthest(points, t.from, t.to, base);
      names = spots.length
        ? spots.map((p) => name(p.lat, p.lng) || 'Sin lugar conocido')
        : [name(far.lat, far.lng) || 'Sin lugar conocido'];
    } else names = [];
    const destinations = names.filter((n, k) => n !== names[k - 1]);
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

  const baseStops = new Set(stops.filter((st) => (dense ? atBase(st) : placeOf.get(st.id) === basePlace)).map((st) => st.id));
  return { base: base.name, baseStops, trips: result };
}

// Un lugar dentro de una frase: «A 300 m de DIXON» → «un punto a 300 m de DIXON»,
// «En DIXON» → «DIXON»; los nombres de sucursal quedan igual
function inProse(name) {
  if (name === START_NAME) return 'el punto de salida';
  if (name === END_NAME) return 'el punto de llegada';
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

// «Parada 3», «Paradas 3 a 5» o '' si en ese viaje no hubo paradas registradas
export function tripStopsLabel(trip) {
  if (trip.stops.length === 0) return '';
  return trip.stops.length === 1 ? `Parada ${trip.stops[0].index}` : `Paradas ${trip.stops[0].index} a ${trip.stops.at(-1).index}`;
}
