import { formatClock, formatKm, formatMinutes, googleMapsUrl } from './trackSummary';
import { renderRouteImage } from './routeImage';
import { chapterSpan, chapterTitle, longestStop, reportPeriod, reportTotals, routeUrl, totalsLine } from './routeReport';
import { plural } from './format';
import { tripStopsLabel } from './trips';

// Excel de recorridos con la marca Madeyso: encabezado con logo, título y periodo,
// encabezados de columna en verde profundo, filetes finos y el pie «MADEYSO» al
// imprimir. «Resumen» (un renglón por recorrido), «Viajes» (las idas y vueltas a la
// base, si las hay), «Paradas» (un renglón por parada) y «Mapas» (la lámina de la ruta
// de cada recorrido, como en el PDF). Fechas y tiempos son valores de Excel de verdad:
// se pueden ordenar, filtrar y sumar.

const C = {
  deep: 'FF0B3D2C',
  green: 'FF00A85A',
  greenInk: 'FF00733E',
  red: 'FFD90012',
  redWash: 'FFFDF0F0',
  ink: 'FF231F20',
  ink3: 'FF5C6560',
  rule: 'FFD3DAD5',
  ruleSoft: 'FFE7ECE8',
  separator: 'FF9FACA4',
  white: 'FFFFFFFF',
};
// Fuentes que tiene cualquier Excel: Georgia hace de serif de informe, Calibri del texto
const SERIF = 'Georgia';
const SANS = 'Calibri';
const HEAD_ROW = 5; // renglón de los encabezados de columna

const DATE_TIME = 'd mmm yyyy hh:mm';
const DATE = 'd mmm yyyy';
const CLOCK = 'hh:mm';
const DURATION = '[h]:mm';
const KM = '0.0';

// Excel guarda fechas sin zona horaria: se escribe la hora local tal como se ve en la app
const excelDate = (d) => new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()));
const days = (minutes) => (Number.isFinite(minutes) ? minutes / 1440 : null);

// Un renglón por viaje: de la salida de la base al regreso
const TRIP_COLUMNS = [
  { header: 'Unidad', width: 11, value: (s) => s.unitId, bold: true },
  { header: 'Placa', width: 12, value: (s) => s.unitName || '' },
  { header: 'Base', width: 18, value: (s) => s.trips.base },
  { header: 'Viaje', width: 7, value: (s, t) => t.n, align: 'center' },
  { header: 'A dónde fue', width: 34, value: (s, t) => t.destinations.join(' → ') },
  { header: 'Paradas', width: 13, value: (s, t) => tripStopsLabel(t) },
  { header: 'Salió', width: 18, value: (s, t) => excelDate(t.depart), numFmt: DATE_TIME },
  { header: 'Regresó', width: 18, value: (s, t) => (t.returned ? excelDate(t.back) : 'Sin regreso'), numFmt: DATE_TIME },
  { header: 'Duración (h:mm)', width: 11, value: (s, t) => days(t.minutes), numFmt: DURATION },
  { header: 'Distancia (km)', width: 11, value: (s, t) => Math.round(t.km * 10) / 10, numFmt: KM },
];

const SUMMARY_COLUMNS = [
  { header: 'Unidad', width: 11, value: (s) => s.unitId, bold: true },
  { header: 'Placa', width: 12, value: (s) => s.unitName || '' },
  { header: 'Inicio', width: 18, value: (s) => excelDate(s.start), numFmt: DATE_TIME },
  { header: 'Fin', width: 18, value: (s) => excelDate(s.end), numFmt: DATE_TIME },
  { header: 'Duración (h:mm)', width: 11, value: (s) => days(s.totalMinutes), numFmt: DURATION, total: true },
  { header: 'Distancia (km)', width: 11, value: (s) => Math.round(s.distanceKm * 10) / 10, numFmt: KM, total: true },
  { header: 'Viajes', width: 8, value: (s) => s.trips?.trips.length || 0, total: true },
  { header: 'Base de los viajes', width: 18, value: (s) => s.trips?.base || '' },
  { header: 'Paradas', width: 9, value: (s) => s.stops.length, total: true },
  { header: 'Tiempo detenido (h:mm)', width: 12, value: (s) => days(s.parkedMinutes), numFmt: DURATION, total: true },
  { header: 'Tiempo en movimiento (h:mm)', width: 13, value: (s) => days(s.movingMinutes), numFmt: DURATION, total: true },
  {
    header: 'Donde estuvo más tiempo',
    width: 34,
    value: (s) => {
      const l = longestStop(s);
      return l ? `${l.place || l.address || `Parada ${l.index}`} · ${formatMinutes(l.minutes)} (parada ${l.index}, ${formatClock(l.arrival)})` : '—';
    },
  },
];

const STOP_COLUMNS = [
  { header: 'Unidad', width: 11, value: (s) => s.unitId, bold: true },
  { header: 'Placa', width: 12, value: (s) => s.unitName || '' },
  { header: 'Fecha', width: 12, value: (s, st) => excelDate(st.arrival), numFmt: DATE },
  { header: 'Parada', width: 8, value: (s, st) => st.index, align: 'center' },
  { header: 'Viaje', width: 8, value: (s, st) => (st.atBase ? 'Base' : st.trip ?? ''), align: 'center' },
  { header: 'Llegada', width: 9, value: (s, st) => excelDate(st.arrival), numFmt: CLOCK, align: 'center' },
  { header: 'Salida', width: 9, value: (s, st) => excelDate(st.departure), numFmt: CLOCK, align: 'center' },
  { header: 'Tiempo detenido (h:mm)', width: 12, value: (s, st) => days(st.minutes), numFmt: DURATION },
  { header: 'Minutos detenido', width: 11, value: (s, st) => st.minutes },
  { header: 'Traslado previo (h:mm)', width: 12, value: (s, st) => days(st.travelMinutes), numFmt: DURATION },
  { header: 'Sucursal', width: 14, value: (s, st) => st.address || '' },
  { header: 'Lugar', width: 28, value: (s, st) => st.place || '' },
  { header: 'Latitud', width: 11, value: (s, st) => st.latitude, numFmt: '0.00000' },
  { header: 'Longitud', width: 11, value: (s, st) => st.longitude, numFmt: '0.00000' },
  {
    header: 'Ubicación',
    width: 20,
    value: (s, st) => (Number.isFinite(st.latitude) && Number.isFinite(st.longitude)
      ? { text: 'Ver en Google Maps', hyperlink: googleMapsUrl(st.latitude, st.longitude), tooltip: 'Abrir la ubicación' }
      : ''),
    link: true,
  },
];

const thin = (argb) => ({ style: 'thin', color: { argb } });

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

// Logo, título, periodo y la regla verde; luego los encabezados de columna
// `table: false`: sin encabezados de columna ni paneles fijos (la hoja de mapas)
function addSheet(book, { name, title, subtitle, columns, logoId, table = true, orientation = 'landscape' }) {
  const ws = book.addWorksheet(name, {
    properties: { tabColor: { argb: C.deep } },
    views: [table ? { state: 'frozen', ySplit: HEAD_ROW, showGridLines: false } : { showGridLines: false }],
    pageSetup: {
      paperSize: 1, // carta
      orientation,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.6, header: 0.3, footer: 0.3 },
      ...(table ? { printTitlesRow: `${HEAD_ROW}:${HEAD_ROW}` } : {}),
    },
    headerFooter: { oddFooter: `&L&"${SANS},Bold"&9MADEYSO&R&"${SANS},Regular"&9Página &P de &N` },
  });
  ws.columns = columns.map((c) => ({ width: c.width }));
  const last = columns.length;

  // Logo a la izquierda, en los dos primeros renglones
  ws.getRow(1).height = 30;
  ws.getRow(2).height = 20;
  ws.getRow(3).height = 8;
  ws.getRow(4).height = 10;
  if (logoId != null) ws.addImage(logoId, { tl: { col: 0.1, row: 0.15 }, ext: { width: 150, height: 51 }, editAs: 'oneCell' });

  ws.mergeCells(1, 3, 1, last);
  Object.assign(ws.getCell(1, 3), {
    value: title,
    font: { name: SERIF, size: 18, color: { argb: C.deep } },
    alignment: { vertical: 'bottom' },
  });
  ws.mergeCells(2, 3, 2, last);
  Object.assign(ws.getCell(2, 3), {
    value: subtitle,
    font: { name: SANS, size: 10, color: { argb: C.ink3 } },
    alignment: { vertical: 'top' },
  });
  for (let c = 1; c <= last; c += 1) ws.getCell(3, c).border = { bottom: { style: 'medium', color: { argb: C.green } } };
  if (!table) return ws;

  const head = ws.getRow(HEAD_ROW);
  head.height = 44;
  columns.forEach((col, i) => {
    Object.assign(head.getCell(i + 1), {
      value: col.header,
      font: { name: SANS, size: 9, bold: true, color: { argb: C.white } },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: C.deep } },
      alignment: { vertical: 'middle', horizontal: col.align || (col.numFmt && col.numFmt !== DATE && col.numFmt !== DATE_TIME ? 'right' : 'left'), wrapText: true, indent: col.align ? 0 : 1 },
    });
  });
  return ws;
}

function fillRow(row, columns, values, { highlight = false, separator = false } = {}) {
  row.height = 18;
  columns.forEach((col, i) => {
    const cell = row.getCell(i + 1);
    cell.value = values[i];
    if (col.numFmt) cell.numFmt = col.numFmt;
    cell.font = col.link && values[i]
      ? { name: SANS, size: 10, color: { argb: C.greenInk }, underline: true }
      : { name: SANS, size: 10, bold: !!col.bold, color: { argb: C.ink } };
    const isNumber = typeof values[i] === 'number' || values[i] instanceof Date;
    cell.alignment = {
      vertical: 'middle',
      horizontal: col.align || (isNumber && col.numFmt !== DATE && col.numFmt !== DATE_TIME ? 'right' : 'left'),
      indent: col.align ? 0 : 1,
    };
    cell.border = { bottom: thin(C.ruleSoft), ...(separator ? { top: thin(C.separator) } : {}) };
    if (highlight) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.redWash } };
  });
}

// Hoja «Mapas»: por cada recorrido, su título, las cifras, la lámina de la ruta con las
// paradas numeradas, qué significa cada marca y el enlace a la ruta en Google Maps.
// Al imprimir, cada recorrido va en su propia hoja.
const PLATE = { width: 760, height: 400 };
const PLATE_ROWS = 20; // 20 renglones de 20 px = 400 px
const MAP_COLUMNS = Array.from({ length: 10 }, () => ({ width: 11 }));

async function addMapsSheet(book, { summaries, subtitle, logoId }) {
  const ws = addSheet(book, { name: 'Mapas', title: 'Mapas de los recorridos', subtitle, columns: MAP_COLUMNS, logoId, table: false, orientation: 'portrait' });
  const last = MAP_COLUMNS.length;
  let r = HEAD_ROW;
  for (const s of summaries) {
    const longest = longestStop(s);
    let image = null;
    try {
      // eslint-disable-next-line no-await-in-loop -- un mapa a la vez: cada uno pide sus mosaicos
      image = await renderRouteImage({ key: s.id, points: s.points, stops: s.stops, longestId: longest?.id, ...PLATE });
    } catch {
      image = null;
    }

    ws.mergeCells(r, 1, r, last);
    Object.assign(ws.getCell(r, 1), { value: chapterTitle(s), font: { name: SERIF, size: 15, color: { argb: C.deep } }, alignment: { vertical: 'bottom' } });
    ws.getRow(r).height = 24;
    ws.mergeCells(r + 1, 1, r + 1, last);
    Object.assign(ws.getCell(r + 1, 1), {
      value: [
        chapterSpan(s),
        formatKm(s.distanceKm),
        s.trips && `${s.trips.trips.length} ${plural(s.trips.trips.length, 'viaje')} desde ${s.trips.base}`,
        `${s.stops.length} ${plural(s.stops.length, 'parada')}`,
        `detenido ${formatMinutes(s.parkedMinutes)}`,
      ].filter(Boolean).join(' · '),
      font: { name: SANS, size: 10, color: { argb: C.ink3 } },
      alignment: { vertical: 'top' },
    });
    ws.getRow(r + 1).height = 18;
    for (let c = 1; c <= last; c += 1) ws.getCell(r + 1, c).border = { bottom: thin(C.green) };
    ws.getRow(r + 2).height = 6;

    const top = r + 3;
    for (let i = 0; i < PLATE_ROWS; i += 1) ws.getRow(top + i).height = 15;
    if (image) {
      const id = book.addImage({ base64: image, extension: 'jpeg' });
      ws.addImage(id, { tl: { col: 0, row: top - 1 }, ext: PLATE, editAs: 'oneCell' });
    } else {
      ws.mergeCells(top, 1, top + PLATE_ROWS - 1, last);
      Object.assign(ws.getCell(top, 1), {
        value: 'Sin puntos GPS para dibujar la ruta.',
        font: { name: SANS, size: 10, color: { argb: C.ink3 } },
        alignment: { vertical: 'middle', horizontal: 'center' },
        border: { top: thin(C.rule), bottom: thin(C.rule), left: thin(C.rule), right: thin(C.rule) },
      });
    }

    let row = top + PLATE_ROWS;
    ws.mergeCells(row, 1, row, last);
    const legend = [
      { text: 'Salida: ', font: { name: SANS, size: 9, bold: true, color: { argb: C.ink3 } } },
      { text: 'anillo blanco · ', font: { name: SANS, size: 9, color: { argb: C.ink3 } } },
      { text: 'Llegada: ', font: { name: SANS, size: 9, bold: true, color: { argb: C.ink3 } } },
      { text: 'cuadro · ', font: { name: SANS, size: 9, color: { argb: C.ink3 } } },
      { text: 'Paradas: ', font: { name: SANS, size: 9, bold: true, color: { argb: C.ink3 } } },
      { text: 'numeradas en orden', font: { name: SANS, size: 9, color: { argb: C.ink3 } } },
    ];
    if (longest) {
      legend.push(
        { text: ' · ', font: { name: SANS, size: 9, color: { argb: C.ink3 } } },
        { text: `En rojo: ${longest.place || `parada ${longest.index}`}, ${formatMinutes(longest.minutes)} (parada ${longest.index})`, font: { name: SANS, size: 9, bold: true, color: { argb: C.red } } },
      );
    }
    Object.assign(ws.getCell(row, 1), { value: { richText: legend }, alignment: { vertical: 'middle', wrapText: true } });
    ws.getRow(row).height = 20;
    row += 1;

    const route = routeUrl(s.points, s.stops);
    if (route) {
      ws.mergeCells(row, 1, row, last);
      Object.assign(ws.getCell(row, 1), {
        value: { text: 'Abrir la ruta en Google Maps', hyperlink: route, tooltip: 'Salida, paradas y llegada en Google Maps' },
        font: { name: SANS, size: 10, color: { argb: C.greenInk }, underline: true },
        alignment: { vertical: 'middle' },
      });
      ws.getRow(row).height = 18;
      row += 1;
    }
    ws.getRow(row).addPageBreak();
    r = row + 1;
  }
  return ws;
}

async function saveBook(book, fileName) {
  const buffer = await book.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: fileName });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export async function exportTracksToExcel(summaries, fileName) {
  const [mod, logo] = await Promise.all([import('exceljs'), loadLogo().catch(() => null)]);
  const ExcelJS = mod.default ?? mod;
  const book = new ExcelJS.Workbook();
  book.creator = 'Madeyso Ferretería';
  book.created = new Date();
  const logoId = logo ? book.addImage({ base64: logo, extension: 'png' }) : null;

  const chapters = summaries.map((summary) => ({ summary }));
  const period = reportPeriod(chapters) || 'Sin recorridos';
  const subtitle = `${period} · ${totalsLine(reportTotals(chapters))}`;

  // Resumen: un renglón por recorrido y el total, que respeta los filtros
  const summary = addSheet(book, { name: 'Resumen', title: 'Reporte de recorridos', subtitle, columns: SUMMARY_COLUMNS, logoId });
  summaries.forEach((s, i) => {
    fillRow(summary.getRow(HEAD_ROW + 1 + i), SUMMARY_COLUMNS, SUMMARY_COLUMNS.map((c) => c.value(s)));
  });
  if (summaries.length > 1) {
    const first = HEAD_ROW + 1;
    const lastRow = HEAD_ROW + summaries.length;
    const total = summary.getRow(lastRow + 1);
    total.height = 20;
    SUMMARY_COLUMNS.forEach((col, i) => {
      const cell = total.getCell(i + 1);
      const letter = summary.getColumn(i + 1).letter;
      if (i === 0) cell.value = 'Total';
      else if (col.total) {
        const result = summaries.reduce((sum, s) => sum + (Number(col.value(s)) || 0), 0);
        cell.value = { formula: `SUBTOTAL(9,${letter}${first}:${letter}${lastRow})`, result };
        if (col.numFmt) cell.numFmt = col.numFmt;
      }
      cell.font = { name: SANS, size: 10, bold: true, color: { argb: C.ink } };
      cell.alignment = { vertical: 'middle', horizontal: col.total ? 'right' : 'left', indent: 1 };
      cell.border = { top: { style: 'thin', color: { argb: C.ink } } };
    });
  }
  if (summaries.length) summary.autoFilter = { from: { row: HEAD_ROW, column: 1 }, to: { row: HEAD_ROW + summaries.length, column: SUMMARY_COLUMNS.length } };

  // Viajes: solo si alguna unidad fue y volvió a su base
  const withTrips = summaries.filter((s) => s.trips);
  if (withTrips.length) {
    const tripsSheet = addSheet(book, { name: 'Viajes', title: 'Viajes de ida y vuelta', subtitle, columns: TRIP_COLUMNS, logoId });
    let tr = HEAD_ROW + 1;
    withTrips.forEach((s, t) => {
      s.trips.trips.forEach((trip, k) => {
        const row = tripsSheet.getRow(tr);
        fillRow(row, TRIP_COLUMNS, TRIP_COLUMNS.map((c) => c.value(s, trip)), { separator: t > 0 && k === 0 });
        if (!trip.returned) row.getCell(8).font = { name: SANS, size: 10, italic: true, color: { argb: C.ink3 } };
        tr += 1;
      });
    });
    tripsSheet.autoFilter = { from: { row: HEAD_ROW, column: 1 }, to: { row: tr - 1, column: TRIP_COLUMNS.length } };
  }

  // Paradas: una regla separa cada recorrido; la parada más larga va en rojo
  const stopsSheet = addSheet(book, { name: 'Paradas', title: 'Paradas de cada recorrido', subtitle, columns: STOP_COLUMNS, logoId });
  let r = HEAD_ROW + 1;
  summaries.forEach((s, t) => {
    const longest = longestStop(s);
    s.stops.forEach((stop, k) => {
      const row = stopsSheet.getRow(r);
      const isLongest = longest?.id === stop.id;
      fillRow(row, STOP_COLUMNS, STOP_COLUMNS.map((c) => c.value(s, stop)), { highlight: isLongest, separator: t > 0 && k === 0 });
      if (isLongest) row.getCell(4).font = { name: SANS, size: 10, bold: true, color: { argb: C.red } };
      r += 1;
    });
  });
  if (r > HEAD_ROW + 1) stopsSheet.autoFilter = { from: { row: HEAD_ROW, column: 1 }, to: { row: r - 1, column: STOP_COLUMNS.length } };

  if (summaries.length) await addMapsSheet(book, { summaries, subtitle, logoId });

  await saveBook(book, fileName);
}
