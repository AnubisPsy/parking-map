import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatMinutes, plural } from './format';
import { localDateKey } from './parkingGroups';
import { renderRouteImage } from './routeImage';
import { chapterSpan, chapterTitle, dayStrip, longestStop, reportTotals, routeUrl } from './routeReport';
import { formatClock, formatKm, googleMapsUrl } from './trackSummary';
import { tripStopsLabel, tripsHeadline, tripsReturnedLine } from './trips';

// PDF tamaño carta del reporte de recorridos, con la misma voz que la página:
// portada verde con el logo y el índice, y una hoja por recorrido con la lámina del
// mapa, las cifras y la tabla de paradas. Medidas en puntos (612 × 792).

const PAGE_W = 612;
const PAGE_H = 792;
const MIN_MAP_H = 200;
const M = 48; // margen
const CONTENT_W = PAGE_W - M * 2;
const COLOR = {
  deep: [11, 61, 44],
  green: [0, 168, 90],
  greenInk: [0, 115, 62],
  red: [217, 0, 18],
  redWash: [253, 240, 240],
  ink: [35, 31, 32],
  ink3: [92, 101, 96],
  rule: [211, 218, 213],
  ruleSoft: [231, 236, 232],
  openingInk: [207, 230, 217],
  wash: [242, 247, 244],
};

const FONTS = [
  ['spectral-500.ttf', 'Spectral', 'normal'],
  ['spectral-600.ttf', 'Spectral', 'bold'],
  ['public-sans-400.ttf', 'PublicSans', 'normal'],
  ['public-sans-700.ttf', 'PublicSans', 'bold'],
  ['public-sans-600.ttf', 'PublicSansSemi', 'normal'],
];

const fontCache = new Map();
async function loadBinary(url) {
  if (!fontCache.has(url)) {
    fontCache.set(url, fetch(url).then((res) => {
      if (!res.ok) throw new Error(`No se pudo cargar ${url}`);
      return res.arrayBuffer();
    }).then((buf) => {
      let binary = '';
      const bytes = new Uint8Array(buf);
      for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(binary);
    }));
  }
  return fontCache.get(url);
}

async function registerFonts(doc) {
  const files = await Promise.all(FONTS.map(([file]) => loadBinary(`/fonts/pdf/${file}`)));
  FONTS.forEach(([file, family, style], i) => {
    doc.addFileToVFS(file, files[i]);
    doc.addFont(file, family, style);
  });
}

async function loadLogo() {
  const res = await fetch('/brand/logo-madeyso.png');
  if (!res.ok) throw new Error('No se pudo cargar el logo');
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
const LOGO_RATIO = 256 / 753;

const font = (doc, family, style, size, color = COLOR.ink) => {
  doc.setFont(family, style);
  doc.setFontSize(size);
  doc.setTextColor(...color);
};

const sameDay = (a, b) => localDateKey(a) === localDateKey(b);
const dayMonth = (d) => d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });

// Devuelve dónde quedó cada renglón del índice ({ row, page, x, y, w, h }), para
// enlazarlo a su hoja cuando ya se sepa en qué página empieza cada recorrido
function drawCover(doc, { logo, period, totals, chapters }) {
  const rows = [];
  const withTrips = chapters.some((c) => c.summary.trips);
  const tripsTotal = chapters.reduce((n, c) => n + (c.summary.trips?.trips.length || 0), 0);
  const bandH = 292;
  doc.setFillColor(...COLOR.deep);
  doc.rect(0, 0, PAGE_W, bandH, 'F');

  // Logo sobre placa blanca
  const logoW = 200;
  const logoH = logoW * LOGO_RATIO;
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(M, 54, logoW + 24, logoH + 20, 3, 3, 'F');
  doc.addImage(logo, 'PNG', M + 12, 64, logoW, logoH, 'logo');

  font(doc, 'Spectral', 'normal', 38, [255, 255, 255]);
  doc.text('Reporte de recorridos', M, 196);
  font(doc, 'PublicSans', 'normal', 13, COLOR.openingInk);
  doc.text(period, M, 224);
  const km = formatKm(totals.km);
  doc.text(`${totals.units} ${plural(totals.units, 'unidad', 'unidades')} · ${totals.tracks} ${plural(totals.tracks, 'recorrido')} · ${km} · ${totals.stops} ${plural(totals.stops, 'parada')}`, M, 244);
  doc.setFillColor(155, 203, 52); // lima, solo como filete de la apertura
  doc.rect(M, 262, 56, 3, 'F');

  font(doc, 'Spectral', 'bold', 17);
  doc.text('Unidades en este reporte', M, bandH + 50);
  doc.setDrawColor(...COLOR.green);
  doc.setLineWidth(1.5);
  doc.line(M, bandH + 60, PAGE_W - M, bandH + 60);

  autoTable(doc, {
    startY: bandH + 68,
    margin: { left: M, right: M, top: 84, bottom: 56 },
    // La columna de viajes solo aparece si alguna unidad fue y volvió
    head: [['Unidad', 'Cuándo', 'Recorrido', ...(withTrips ? ['Viajes'] : []), 'Paradas', 'Detenido']],
    body: chapters.map(({ summary: s }) => [
      chapterTitle(s), chapterSpan(s), formatKm(s.distanceKm),
      ...(withTrips ? [s.trips ? String(s.trips.trips.length) : '—'] : []),
      String(s.stops.length), formatMinutes(s.parkedMinutes),
    ]),
    foot: chapters.length > 1
      ? [['Total', '', formatKm(totals.km), ...(withTrips ? [String(tripsTotal)] : []), String(totals.stops), formatMinutes(totals.parkedMinutes)]]
      : undefined,
    ...tableStyle(),
    columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 0: { font: 'PublicSansSemi', fontStyle: 'normal' } },
    didParseCell: (data) => {
      if (data.section !== 'body' && data.column.index >= 2) data.cell.styles.halign = 'right';
      // La unidad se lee como enlace: lleva a su hoja
      if (data.section === 'body' && data.column.index === 0) data.cell.styles.textColor = COLOR.greenInk;
    },
    didDrawCell: (data) => {
      if (data.section !== 'body' || data.column.index !== 0) return;
      rows.push({
        row: data.row.index,
        page: doc.getCurrentPageInfo().pageNumber,
        x: data.cell.x,
        y: data.cell.y,
        w: CONTENT_W,
        h: data.cell.height,
      });
    },
  });

  // Los visores de PDF del navegador abren los enlaces encima del PDF; Ctrl + clic los
  // abre aparte. En el teléfono y en los lectores instalados no hace falta.
  font(doc, 'PublicSans', 'normal', 8.5, COLOR.ink3);
  doc.text('En el navegador, usa Ctrl + clic para abrir los mapas en otra pestaña.', M, doc.lastAutoTable.finalY + 22);
  return rows;
}

function tableStyle() {
  return {
    theme: 'plain',
    styles: { font: 'PublicSans', fontSize: 9.5, textColor: COLOR.ink, cellPadding: { top: 6, bottom: 6, left: 6, right: 6 }, lineColor: COLOR.ruleSoft, lineWidth: { bottom: 0.6 } },
    headStyles: { font: 'PublicSansSemi', fontStyle: 'normal', fontSize: 8.5, textColor: COLOR.ink3, lineColor: COLOR.ink, lineWidth: { bottom: 0.9 } },
    footStyles: { font: 'PublicSansSemi', fontStyle: 'normal', textColor: COLOR.ink, lineColor: COLOR.ink, lineWidth: { top: 0.9 } },
  };
}

async function drawChapter(doc, { summary: s, points }) {
  doc.addPage();
  const page = doc.getCurrentPageInfo().pageNumber;
  let y = 100;
  font(doc, 'Spectral', 'bold', 22);
  doc.text(chapterTitle(s), M, y);
  y += 18;
  font(doc, 'PublicSans', 'normal', 10.5, COLOR.ink3);
  doc.text(chapterSpan(s), M, y);
  y += 10;
  doc.setDrawColor(...COLOR.green);
  doc.setLineWidth(1.5);
  doc.line(M, y, PAGE_W - M, y);
  y += 14;

  const longest = longestStop(s);
  const flagText = longest
    ? `Donde estuvo más tiempo: ${longest.place || `parada ${longest.index}`}, ${formatMinutes(longest.minutes)} (parada ${longest.index})`
    : null;
  font(doc, 'PublicSansSemi', 'normal', 10);
  const flagLines = flagText ? doc.splitTextToSize(flagText, CONTENT_W - 34) : [];
  const flagH = flagText ? flagLines.length * 13 + 14 : 0;
  // Idas y vueltas a la base: nota verde y tabla de viajes antes de las paradas
  const trips = s.trips;
  const tripsText = trips ? `${tripsHeadline(trips)}. ${tripsReturnedLine(trips)}` : null;
  const tripsLines = tripsText ? doc.splitTextToSize(tripsText, CONTENT_W - 28) : [];
  const tripsNoteH = tripsText ? tripsLines.length * 13 + 14 : 0;
  const tripsTableH = trips ? 20 + 26 + trips.trips.length * 23.5 + 18 + 20 : 0;

  // Una hoja por recorrido: si las tablas no caben bajo la lámina completa, la lámina se
  // achica (hasta un mínimo) en vez de mandar las últimas filas a otra hoja. Si ni así
  // caben, la lámina va completa y las tablas siguen en la hoja siguiente.
  const tableH = s.stops.length ? 26 + s.stops.length * 23.5 : 20;
  const below = 13 + 30 + 44 + 40 + (flagH ? flagH + 16 : 0) + (tripsNoteH ? tripsNoteH + 12 : 0) + tripsTableH + tableH;
  const fullH = CONTENT_W * (400 / 760);
  const room = PAGE_H - 56 - y - below;
  const mapH = room >= MIN_MAP_H ? Math.min(fullH, room) : fullH;
  let image = null;
  try {
    image = await renderRouteImage({
      key: s.id,
      points,
      stops: s.stops,
      longestId: longest?.id,
      height: Math.round((760 * mapH) / CONTENT_W),
    });
  } catch {
    image = null;
  }
  const route = routeUrl(points, s.stops);
  if (image) {
    doc.addImage(image, 'JPEG', M, y, CONTENT_W, mapH, `mapa-${s.id}`, 'FAST');
    // Tocar la lámina abre la ruta completa en Google Maps, donde sí se mueve y se acerca
    if (route) doc.link(M, y, CONTENT_W, mapH, { url: route });
  } else {
    doc.setDrawColor(...COLOR.rule);
    doc.setLineDashPattern([3, 3], 0);
    doc.rect(M, y, CONTENT_W, mapH);
    doc.setLineDashPattern([], 0);
    font(doc, 'PublicSans', 'normal', 10, COLOR.ink3);
    doc.text('Sin puntos GPS para dibujar la ruta.', PAGE_W / 2, y + mapH / 2, { align: 'center' });
  }
  y += mapH + 13;

  // Leyenda de la lámina, igual que en la app
  let lx = M;
  const legend = (draw, text) => {
    draw(lx + 5, y - 3);
    font(doc, 'PublicSans', 'normal', 8.5, COLOR.ink3);
    doc.text(text, lx + 14, y);
    lx += 14 + doc.getTextWidth(text) + 16;
  };
  if (points.length > 1) {
    legend((x, cy) => { doc.setDrawColor(...COLOR.deep); doc.setLineWidth(1.6); doc.setFillColor(255, 255, 255); doc.circle(x, cy, 3.4, 'FD'); }, 'Salida');
    legend((x, cy) => { doc.setFillColor(...COLOR.deep); doc.rect(x - 3.8, cy - 3.8, 7.6, 7.6, 'F'); doc.setFillColor(255, 255, 255); doc.rect(x - 1.3, cy - 1.3, 2.6, 2.6, 'F'); }, 'Llegada');
  }
  if (s.stops.length) legend((x, cy) => { doc.setFillColor(...COLOR.deep); doc.circle(x, cy, 4, 'F'); }, 'Parada, en orden');
  if (longest) legend((x, cy) => { doc.setFillColor(...COLOR.red); doc.circle(x, cy, 4, 'F'); }, 'Donde estuvo más tiempo');
  if (route) {
    const label = 'Abrir la ruta en Google Maps';
    font(doc, 'PublicSansSemi', 'normal', 8.5, COLOR.greenInk);
    const w = doc.getTextWidth(label);
    doc.text(label, PAGE_W - M, y, { align: 'right' });
    doc.setDrawColor(...COLOR.greenInk);
    doc.setLineWidth(0.5);
    doc.line(PAGE_W - M - w, y + 1.5, PAGE_W - M, y + 1.5);
    doc.link(PAGE_W - M - w, y - 8, w, 11, { url: route });
  }
  y += 30;

  // Cuatro cifras en fila, cada una con su rótulo literal
  const figures = [
    ['Recorrido', formatKm(s.distanceKm)],
    ['Paradas', String(s.stops.length)],
    ['Detenido', formatMinutes(s.parkedMinutes)],
    ['En marcha', formatMinutes(s.movingMinutes)],
  ];
  const colW = (CONTENT_W - 3 * 18) / 4;
  figures.forEach(([label, value], i) => {
    const x = M + i * (colW + 18);
    doc.setDrawColor(...COLOR.rule);
    doc.setLineWidth(0.6);
    doc.line(x, y - 12, x + colW, y - 12);
    font(doc, 'PublicSans', 'normal', 9, COLOR.ink3);
    doc.text(label, x, y);
    font(doc, 'Spectral', 'normal', 20, COLOR.deep);
    doc.text(value, x, y + 22);
  });
  y += 44;

  y = drawDayStrip(doc, s, longest, y);

  if (tripsText) {
    font(doc, 'PublicSansSemi', 'normal', 10);
    doc.setFillColor(...COLOR.wash);
    doc.rect(M, y, CONTENT_W, tripsNoteH, 'F');
    doc.setFillColor(...COLOR.greenInk);
    doc.rect(M, y, 3, tripsNoteH, 'F');
    doc.text(tripsLines, M + 14, y + 17);
    y += tripsNoteH + (flagText ? 12 : 16);
  }

  if (flagText) {
    font(doc, 'PublicSansSemi', 'normal', 10);
    doc.setFillColor(...COLOR.redWash);
    doc.rect(M, y, CONTENT_W, flagH, 'F');
    drawFlag(doc, M + 10, y + 7);
    doc.text(flagLines, M + 26, y + 17);
    y += flagH + 16;
  }

  if (s.stops.length === 0) {
    font(doc, 'PublicSans', 'normal', 10, COLOR.ink3);
    doc.text('Este recorrido no trae paradas registradas.', M, y + 10);
    return page;
  }

  const multiDay = !sameDay(s.start, s.end);
  const when = (d) => (multiDay || !sameDay(d, s.start) ? `${dayMonth(d)}, ${formatClock(d)}` : formatClock(d));

  if (trips) {
    y = subtitle(doc, `Viajes desde ${trips.base}`, y, Math.min(trips.trips.length, 20));
    autoTable(doc, {
      startY: y,
      margin: { left: M, right: M, top: 84, bottom: 56 },
      head: [['Viaje', 'A dónde fue', 'Salió', 'Regresó', 'Duración', 'Recorrido']],
      body: trips.trips.map((trip) => [
        String(trip.n),
        [trip.destinations.join(' → '), tripStopsLabel(trip).toLowerCase()].filter(Boolean).join(' · '),
        when(trip.depart),
        trip.returned ? when(trip.back) : 'Sin regreso',
        formatMinutes(trip.minutes),
        formatKm(trip.km),
      ]),
      ...tableStyle(),
      columnStyles: {
        0: { cellWidth: 36, font: 'PublicSans', fontStyle: 'bold', textColor: COLOR.deep },
        2: { halign: 'right', cellWidth: 62 },
        3: { halign: 'right', cellWidth: 66 },
        4: { halign: 'right', cellWidth: 66 },
        5: { halign: 'right', cellWidth: 62 },
      },
      didParseCell: (data) => {
        if (data.section === 'head' && data.column.index >= 2) data.cell.styles.halign = 'right';
        if (data.section === 'body' && data.column.index === 3 && !trips.trips[data.row.index].returned) data.cell.styles.textColor = COLOR.ink3;
      },
    });
    y = subtitle(doc, 'Paradas', doc.lastAutoTable.finalY + 18);
  }

  autoTable(doc, {
    startY: y,
    margin: { left: M, right: M, top: 84, bottom: 56 },
    head: [['#', 'Dónde se detuvo', 'Llegada', 'Salida', 'Cuánto tiempo']],
    body: s.stops.map((stop) => [String(stop.index), `${stop.place || '—'}${stop.atBase ? ' · base' : ''}`, when(stop.arrival), when(stop.departure), formatMinutes(stop.minutes)]),
    ...tableStyle(),
    columnStyles: {
      0: { cellWidth: 26, font: 'PublicSans', fontStyle: 'bold', textColor: COLOR.deep },
      2: { halign: 'right', cellWidth: 74 },
      3: { halign: 'right', cellWidth: 74 },
      4: { halign: 'right', cellWidth: 80 },
    },
    didParseCell: (data) => {
      if (data.section === 'head' && data.column.index >= 2) data.cell.styles.halign = 'right';
      if (data.section === 'body' && longest && s.stops[data.row.index]?.id === longest.id) {
        data.cell.styles.fillColor = COLOR.redWash;
        if (data.column.index === 0) data.cell.styles.textColor = COLOR.red;
      }
      // El lugar se lee como enlace: abre la parada en Google Maps
      if (data.section === 'body' && data.column.index === 1 && hasPlace(s.stops[data.row.index])) {
        data.cell.styles.textColor = COLOR.greenInk;
      }
    },
    didDrawCell: (data) => {
      const stop = s.stops[data.row.index];
      if (data.section !== 'body' || data.column.index !== 1 || !hasPlace(stop)) return;
      doc.link(data.cell.x, data.cell.y, data.cell.width, data.cell.height, { url: googleMapsUrl(stop.latitude, stop.longitude) });
    },
  });
  return page;
}

// Rótulo de una tabla dentro del capítulo; devuelve dónde empieza la tabla. `rows` son
// las filas que deben quedar con el rótulo: si no caben al pie, todo pasa a la hoja
// siguiente (la tabla de viajes va entera; la de paradas, al menos con dos filas).
function subtitle(doc, text, y, rows = 2) {
  if (y + 20 + 26 + rows * 23.5 > PAGE_H - 56) {
    doc.addPage();
    y = 92;
  }
  font(doc, 'Spectral', 'bold', 13, COLOR.deep);
  doc.text(text, M, y + 12);
  return y + 20;
}

const hasPlace = (stop) => Number.isFinite(stop?.latitude) && Number.isFinite(stop?.longitude);

// La misma bandera que la app: asta y paño rojo
function drawFlag(doc, x, y) {
  doc.setDrawColor(...COLOR.red);
  doc.setLineWidth(1.3);
  doc.line(x, y, x, y + 12);
  doc.setFillColor(...COLOR.red);
  doc.triangle(x, y, x + 9, y + 3.2, x, y + 6.6, 'F');
}

// Jornada de salida a llegada: verde en marcha, verde profundo cada parada, rojo la más larga
function drawDayStrip(doc, s, longest, y) {
  const h = 14;
  doc.setFillColor(...COLOR.ruleSoft);
  doc.rect(M, y, CONTENT_W, h, 'F');
  for (const seg of dayStrip(s)) {
    const x = M + seg.from * CONTENT_W;
    const w = (seg.to - seg.from) * CONTENT_W;
    if (seg.kind === 'moving') {
      doc.setFillColor(...COLOR.green);
      doc.rect(x, y + 5, w, h - 10, 'F');
    } else {
      doc.setFillColor(...(seg.stop.id === longest?.id ? COLOR.red : COLOR.deep));
      doc.rect(x + 0.4, y, Math.max(0.8, w - 0.8), h, 'F');
      if (w > 16) {
        font(doc, 'PublicSans', 'bold', 7.5, [255, 255, 255]);
        doc.text(String(seg.stop.index), x + w / 2, y + 9.8, { align: 'center' });
      }
    }
  }
  font(doc, 'PublicSans', 'normal', 8.5, COLOR.ink3);
  doc.text(`Salida ${formatClock(s.start)}`, M, y + h + 11);
  doc.text(`Llegada ${formatClock(s.end)}`, PAGE_W - M, y + h + 11, { align: 'right' });
  return y + h + 26;
}

// Encabezado corrido y pie con número de página en todas las hojas menos la portada
function drawRunningParts(doc, { logo, period }) {
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    if (i > 1) {
      const logoW = 96;
      doc.addImage(logo, 'PNG', M, 30, logoW, logoW * LOGO_RATIO, 'logo');
      font(doc, 'PublicSans', 'normal', 9, COLOR.ink3);
      doc.text(`Reporte de recorridos · ${period}`, PAGE_W - M, 46, { align: 'right' });
      const back = 'Volver al índice';
      font(doc, 'PublicSansSemi', 'normal', 9, COLOR.greenInk);
      const bw = doc.getTextWidth(back);
      doc.text(back, PAGE_W - M, 61, { align: 'right' });
      doc.setDrawColor(...COLOR.greenInk);
      doc.setLineWidth(0.5);
      doc.line(PAGE_W - M - bw, 62.5, PAGE_W - M, 62.5);
      doc.link(PAGE_W - M - bw, 52, bw, 12, { pageNumber: 1 });
      doc.setDrawColor(...COLOR.rule);
      doc.setLineWidth(0.6);
      doc.line(M, 72, PAGE_W - M, 72);
    }
    doc.setDrawColor(...COLOR.green);
    doc.setLineWidth(1);
    doc.line(M, PAGE_H - 40, PAGE_W - M, PAGE_H - 40);
    font(doc, 'PublicSansSemi', 'normal', 8.5, COLOR.ink3);
    doc.text('MADEYSO', M, PAGE_H - 26, { charSpace: 0.6 });
    font(doc, 'PublicSans', 'normal', 8.5, COLOR.ink3);
    doc.text(`Página ${i} de ${pages}`, PAGE_W - M, PAGE_H - 26, { align: 'right' });
  }
}

export async function downloadRouteReportPdf({ chapters, period, fileName }) {
  const doc = new jsPDF({ unit: 'pt', format: 'letter', compress: true });
  const [logo] = await Promise.all([loadLogo(), registerFonts(doc)]);
  const totals = reportTotals(chapters);
  doc.setProperties({ title: `Reporte de recorridos · ${period}`, author: 'Madeyso Ferretería', subject: 'Recorridos GPS de la flota' });

  const indexRows = drawCover(doc, { logo, period, totals, chapters });
  const starts = [];
  for (const chapter of chapters) {
    // eslint-disable-next-line no-await-in-loop -- un mapa a la vez: cada uno pide sus mosaicos
    starts.push(await drawChapter(doc, chapter));
  }

  // Cada renglón del índice lleva a la hoja de su recorrido
  for (const { row, page, x, y, w, h } of indexRows) {
    doc.setPage(page);
    doc.link(x, y, w, h, { pageNumber: starts[row] });
  }

  // Marcadores del documento: el panel lateral del lector, una entrada por recorrido
  doc.outline.add(null, 'Portada e índice', { pageNumber: 1 });
  chapters.forEach(({ summary: s }, i) => {
    doc.outline.add(null, `${chapterTitle(s)} · ${chapterSpan(s)}`, { pageNumber: starts[i] });
  });

  drawRunningParts(doc, { logo, period });
  doc.save(fileName);
}
