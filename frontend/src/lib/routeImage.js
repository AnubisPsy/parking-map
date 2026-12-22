// Captura estática de un recorrido: mosaicos del mapa híbrido de Google con la ruta y
// las paradas numeradas dibujadas encima. La usan la lámina del reporte en pantalla y
// el PDF, así que se genera una vez por recorrido y tamaño, y se guarda en memoria.
// Google sirve sus mosaicos con CORS abierto, por eso el lienzo se puede exportar.

const TILE = 256;
const MAX_ZOOM = 17;
const TILE_TIMEOUT_MS = 10000;
const tileUrl = (x, y, z) => `https://mt${(x + y) % 4}.google.com/vt/lyrs=y&hl=es&x=${x}&y=${y}&z=${z}`;

export const ROUTE_COLORS = {
  casing: '#ffffff',
  route: '#00a85a',
  stop: '#0b3d2c',
  longest: '#d90012',
  fallback: '#dfe6e1',
};

// Web Mercator: píxel global en un zoom dado
function project(lat, lng, z) {
  const scale = TILE * 2 ** z;
  const sin = Math.min(Math.max(Math.sin((lat * Math.PI) / 180), -0.9999), 0.9999);
  return {
    x: ((lng + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  };
}

function loadTile(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => { img.src = ''; resolve(null); }, TILE_TIMEOUT_MS);
    img.onload = () => { clearTimeout(timer); resolve(img); };
    img.onerror = () => { clearTimeout(timer); resolve(null); };
    img.src = url;
  });
}

// Con miles de puntos basta uno cada pocos píxeles: el trazo se ve igual y se dibuja rápido
function simplify(pixels, minGap = 1.5) {
  const out = [];
  for (const p of pixels) {
    const last = out[out.length - 1];
    if (!last || Math.abs(p.x - last.x) + Math.abs(p.y - last.y) >= minGap) out.push(p);
  }
  return out;
}

function drawMarker(ctx, x, y, label, { radius, fill, scale }) {
  ctx.beginPath();
  ctx.arc(x, y, radius * scale, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2.5 * scale;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${(label.length > 1 ? 11 : 12.5) * scale}px "Public Sans", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y + 0.5 * scale);
}

const cache = new Map();

// `points`: [{ lat, lng }]; `stops`: [{ id, index, latitude, longitude }]; `longestId`: la
// parada más larga, marcada en rojo. Devuelve un data URL JPEG, o null sin nada que dibujar.
export function renderRouteImage({ key, points = [], stops = [], longestId, width = 760, height = 400, scale = 2 }) {
  const cacheKey = `${key}:${width}x${height}@${scale}`;
  if (!cache.has(cacheKey)) {
    const job = draw({ points, stops, longestId, width, height, scale }).catch((err) => {
      cache.delete(cacheKey);
      throw err;
    });
    cache.set(cacheKey, job);
  }
  return cache.get(cacheKey);
}

async function draw({ points, stops, longestId, width, height, scale }) {
  const coords = [
    ...points.map((p) => [p.lat, p.lng]),
    ...stops.map((s) => [s.latitude, s.longitude]),
  ].filter(([lat, lng]) => Number.isFinite(lat) && Number.isFinite(lng));
  if (coords.length === 0) return null;

  // El mayor zoom en el que todo cabe con margen (los números no tocan el borde)
  const pad = 36;
  let zoom = MAX_ZOOM;
  let box;
  for (; zoom > 2; zoom--) {
    const px = coords.map(([lat, lng]) => project(lat, lng, zoom));
    box = {
      minX: Math.min(...px.map((p) => p.x)), maxX: Math.max(...px.map((p) => p.x)),
      minY: Math.min(...px.map((p) => p.y)), maxY: Math.max(...px.map((p) => p.y)),
    };
    if (box.maxX - box.minX <= width - pad * 2 && box.maxY - box.minY <= height - pad * 2) break;
  }
  const originX = (box.minX + box.maxX) / 2 - width / 2;
  const originY = (box.minY + box.maxY) / 2 - height / 2;

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.fillStyle = ROUTE_COLORS.fallback;
  ctx.fillRect(0, 0, width, height);

  // Mosaicos: se piden todos a la vez; uno que falle deja ver el fondo, no rompe la lámina
  const count = 2 ** zoom;
  const tiles = [];
  for (let tx = Math.floor(originX / TILE); tx <= Math.floor((originX + width) / TILE); tx++) {
    for (let ty = Math.floor(originY / TILE); ty <= Math.floor((originY + height) / TILE); ty++) {
      if (ty < 0 || ty >= count) continue;
      const wrapped = ((tx % count) + count) % count;
      tiles.push(loadTile(tileUrl(wrapped, ty, zoom)).then((img) => ({ img, tx, ty })));
    }
  }
  for (const { img, tx, ty } of await Promise.all(tiles)) {
    if (img) ctx.drawImage(img, tx * TILE - originX, ty * TILE - originY, TILE, TILE);
  }
  const loadedAny = tiles.length > 0;

  // Ruta: borde blanco y trazo verde encima, para que se lea sobre el satélite
  const toLocal = (lat, lng) => {
    const p = project(lat, lng, zoom);
    return { x: p.x - originX, y: p.y - originY };
  };
  const path = simplify(points.map((p) => toLocal(p.lat, p.lng)));
  if (path.length > 1) {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const [color, w] of [[ROUTE_COLORS.casing, 7], [ROUTE_COLORS.route, 4]]) {
      ctx.beginPath();
      path.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.stroke();
    }
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // Paradas numeradas; la más larga al final para que quede encima de las demás
  const placed = [];
  const ordered = [...stops].sort((a, b) => (a.id === longestId) - (b.id === longestId));
  for (const s of ordered) {
    if (!Number.isFinite(s.latitude) || !Number.isFinite(s.longitude)) continue;
    const p = toLocal(s.latitude, s.longitude);
    const longest = s.id === longestId;
    const radius = longest ? 13 : 11;
    drawMarker(ctx, p.x * scale, p.y * scale, String(s.index), {
      radius,
      fill: longest ? ROUTE_COLORS.longest : ROUTE_COLORS.stop,
      scale,
    });
    placed.push({ x: p.x, y: p.y, r: radius });
  }

  // Salida (anillo) y llegada (cuadro) encima de las paradas. Si caen sobre un marcador se
  // corren a su esquina (salida arriba a la izquierda, llegada abajo a la derecha), para que
  // la marca que anuncia la leyenda siempre se vea.
  const clear = (pt, dir) => {
    const hit = placed.find((m) => Math.hypot(m.x - pt.x, m.y - pt.y) < m.r + 8);
    return hit ? { x: hit.x + dir * hit.r * 0.9, y: hit.y + dir * hit.r * 0.9 } : pt;
  };
  if (path.length > 1) {
    const first = clear(path[0], -1);
    let last = clear(path[path.length - 1], 1);
    if (Math.hypot(last.x - first.x, last.y - first.y) < 14) last = { x: first.x + 13, y: first.y + 13 };
    ctx.beginPath();
    ctx.arc(first.x * scale, first.y * scale, 7 * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 3.5 * scale;
    ctx.strokeStyle = ROUTE_COLORS.stop;
    ctx.stroke();
    const half = 7 * scale;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(last.x * scale - half - 2 * scale, last.y * scale - half - 2 * scale, (half + 2 * scale) * 2, (half + 2 * scale) * 2);
    ctx.fillStyle = ROUTE_COLORS.stop;
    ctx.fillRect(last.x * scale - half, last.y * scale - half, half * 2, half * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(last.x * scale - 2.5 * scale, last.y * scale - 2.5 * scale, 5 * scale, 5 * scale);
  }

  // Atribución que exige Google, en la esquina inferior derecha
  if (loadedAny) {
    ctx.font = `500 ${10 * scale}px "Public Sans", Arial, sans-serif`;
    const text = '© Google';
    const w = ctx.measureText(text).width + 10 * scale;
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(canvas.width - w, canvas.height - 16 * scale, w, 16 * scale);
    ctx.fillStyle = '#231f20';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width - 5 * scale, canvas.height - 8 * scale);
  }

  return canvas.toDataURL('image/jpeg', 0.86);
}
