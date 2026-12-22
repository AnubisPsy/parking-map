---
version: 1
slug: "src-pages-reports-jsx"
primary_target: "src/pages/Reports.jsx"
related_targets: ["src/pages/ReportDetail.jsx","src/pages/InfractionDetail.jsx","src/pages/SharedReport.jsx","src/pages/SharedTracks.jsx"]
---

# Superficie: reportes Madeyso (lista de reportes, reporte de recorridos, semanal, infracciones; app, enlace compartido y PDF)

Modo: Read. Público: gerencia (teléfono, impreso, PDF) y supervisor (escritorio, prepara y comparte).
Tarea: entender qué hizo cada unidad en el periodo, dónde se detuvo y cuánto tiempo; leer los semanales y las infracciones con la misma voz.
Conservar: funciones actuales (importar, borrar con deshacer, comparar con el anterior, pestañas por día, compartir con vencimiento, exportar a Excel), textos de producto, accesibilidad. El resto de la app no cambia.

## Direction contract

THESIS: Cada reporte se lee como la memoria institucional de Madeyso: apertura en verde profundo con el logo en placa blanca y capítulos por unidad con una lámina de mapa grande. Rechaza el «tablero SaaS con tarjetas de cifras» y el reporte genérico de plataforma de rastreo.

OWN-WORLD: Blanco de papel couché; verde profundo #0b3d2c para las aperturas; verde Madeyso #00a85a como regla de capítulo y ruta; lima #9bcb34 solo en detalles; tinta #231f20; rojo #d90012 solo para la parada más larga y las alertas. Títulos en Spectral (serif de informe), texto y cifras en Public Sans tabular. Sin tarjetas con sombra: reglas finas, tablas densas, cifras grandes en serif con su rótulo literal.

STORY: Gerencia abre el enlace o el PDF, reconoce a Madeyso, lee el periodo y el total, y recorre unidad por unidad: ruta, cifras, dónde estuvo más tiempo y la lista de paradas. El supervisor elige periodo y unidades, lo ve en la app, lo comparte o descarga el PDF.

FIRST VIEWPORT: Barra de la app; banda de apertura verde profundo (logo en placa blanca a la izquierda, título «Reporte de recorridos» en serif grande, periodo y totales debajo, acciones Compartir y Descargar PDF a la derecha). Debajo, el primer capítulo: encabezado de unidad con regla verde, lámina de mapa de 760 px con la ruta y paradas numeradas, columna de cuatro cifras con la parada más larga marcada, tabla de paradas a todo el ancho.

FORM: Memoria institucional, posición 3 de la lista ordenada (asignada por la tirada). seed:de45645ea91f6ace. Elevaciones: tablas densas tabulares sin tarjetas (Campo de datos); bandera en la parada más larga (Mesa de corte); un eje de tiempo por unidad (Inmersión); rótulos literales (Gramática industrial); cada cifra junto a su prueba (Producto monocromo).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Adaptaciones citadas

- Índice antes del primer capítulo cuando el reporte trae más de un recorrido («Unidades en este reporte», con totales y enlaces a cada capítulo). Razón: superficie en modo Read; con varias unidades el lector necesita orientarse antes de recorrer capítulos, y el PDF hace lo mismo en su portada. Con un solo recorrido no hay índice y el capítulo queda directamente bajo la apertura, como dice FIRST VIEWPORT.
- Enlace compartido sin la barra superior de la app: la apertura ya lleva la marca Madeyso y el aviso «Solo lectura · vence…».
