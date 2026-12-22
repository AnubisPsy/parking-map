---
name: Reportes Madeyso
description: La sección Reportes de Parking Map, en la marca Madeyso Ferretería, leída como una memoria institucional.
colors:
  verde-profundo: "#0b3d2c"
  verde-profundo-hover: "#0f4d38"
  verde-madeyso: "#00a85a"
  verde-tinta: "#00733e"
  verde-tinta-hover: "#005f33"
  lima: "#9bcb34"
  rojo-madeyso: "#d90012"
  rojo-lavado: "#fdf0f0"
  tinta: "#231f20"
  tinta-2: "#434a46"
  tinta-3: "#5c6560"
  regla: "#d3dad5"
  regla-suave: "#e7ece8"
  borde-fuerte: "#aab5ae"
  lavado-verde: "#f2f7f4"
  hover-verde: "#eaf2ed"
  tinta-apertura: "#cfe6d9"
  papel: "#ffffff"
typography:
  display:
    fontFamily: "Spectral, Georgia, 'Times New Roman', serif"
    fontSize: "clamp(26px, 3.2vw, 42px)"
    fontWeight: 500
    lineHeight: 1.08
    letterSpacing: "-0.012em"
  headline:
    fontFamily: "Spectral, Georgia, 'Times New Roman', serif"
    fontSize: "clamp(22px, 2.4vw, 30px)"
    fontWeight: 600
    lineHeight: 1.15
  title:
    fontFamily: "Spectral, Georgia, 'Times New Roman', serif"
    fontSize: "22px"
    fontWeight: 600
    letterSpacing: "-0.005em"
  figure:
    fontFamily: "Spectral, Georgia, 'Times New Roman', serif"
    fontSize: "clamp(26px, 2.3vw, 34px)"
    fontWeight: 500
    lineHeight: 1.1
  body:
    fontFamily: "'Public Sans', 'Segoe UI', system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    fontFeature: "tnum"
  label:
    fontFamily: "'Public Sans', 'Segoe UI', system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    fontFeature: "tnum"
  table-head:
    fontFamily: "'Public Sans', 'Segoe UI', system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
rounded:
  lamina: "3px"
  base: "4px"
spacing:
  fila: "10px"
  pieza: "20px"
  capitulo: "48px"
  capitulo-telefono: "36px"
  medida: "1180px"
components:
  apertura:
    backgroundColor: "{colors.verde-profundo}"
    textColor: "{colors.papel}"
    padding: "22px clamp(16px, 4vw, 56px)"
  placa-logo:
    backgroundColor: "{colors.papel}"
    rounded: "{rounded.base}"
    padding: "10px 14px"
  boton-apertura-principal:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.verde-profundo}"
    rounded: "{rounded.base}"
    height: "38px"
  boton-apertura-secundario:
    backgroundColor: "transparent"
    textColor: "{colors.papel}"
    rounded: "{rounded.base}"
    height: "38px"
  boton-apertura-secundario-hover:
    backgroundColor: "{colors.verde-profundo-hover}"
  boton-documento-principal:
    backgroundColor: "{colors.verde-profundo}"
    textColor: "{colors.papel}"
    rounded: "{rounded.base}"
  boton-documento-principal-hover:
    backgroundColor: "{colors.verde-profundo-hover}"
  barra-filtros:
    backgroundColor: "{colors.lavado-verde}"
    textColor: "{colors.tinta-2}"
    padding: "10px clamp(16px, 4vw, 56px)"
  cifra:
    textColor: "{colors.verde-profundo}"
    typography: "{typography.figure}"
  bandera-parada-larga:
    backgroundColor: "{colors.rojo-lavado}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.base}"
    padding: "12px 14px"
  lamina-mapa:
    backgroundColor: "{colors.regla-suave}"
    rounded: "{rounded.lamina}"
  franja-jornada:
    backgroundColor: "{colors.regla-suave}"
    height: "26px"
---

# Design System: Reportes Madeyso

## Overview

**Creative North Star: "La memoria institucional"**

Este sistema nació en la sección Reportes: la lista de reportes, el reporte de recorridos, los semanales y las infracciones, en la app, en los enlaces compartidos y en el PDF tamaño carta. Todo vive bajo la clase `.memoria`, que redefine dentro de los reportes las variables que usa la app (`--accent`, `--ink`, `--border`, `--danger` y las demás) para que apunten a la paleta Madeyso. La app de operación (Mapa, Recorridos, la barra superior y sus vistas compartidas) también lleva la marca, en un registro más sobrio: `src/styles/madeyso.css` cambia los valores de `src/index.css` por la paleta del logo, Public Sans para el texto, Spectral para los títulos de pantalla y las cifras, y esquinas de 4–8px. La barra superior lleva el logo y una regla verde; en los reportes muestra solo el nombre, porque el logo ya va en grande en la apertura. Los colores de cada unidad en el mapa no cambian: son datos, no marca. `.memoria` suma encima el registro de informe: la apertura verde profundo, los capítulos y la lámina.

Cada reporte se lee como un documento impreso de la empresa: una apertura en verde profundo con el logo sobre una placa blanca, y debajo capítulos sobre papel blanco, uno por recorrido, separados por una regla verde. Cada capítulo trae una lámina de mapa grande, cuatro cifras en serif con su rótulo literal, la franja de la jornada en proporción al tiempo y la tabla de paradas en orden. El tono es serio pero elegante: tablas densas y tabulares, reglas finas, ninguna tarjeta con sombra.

Rechazado de forma expresa: el tablero SaaS con tarjetas de cifras y el reporte genérico de plataforma de rastreo.

**Key Characteristics:**
- Apertura verde profundo con el logo en placa blanca; es la única superficie oscura.
- Papel blanco, reglas finas y tablas densas en lugar de tarjetas.
- Títulos y cifras en Spectral; texto, rótulos y tablas en Public Sans con números tabulares.
- El rojo del logo marca solo la parada más larga y las alertas.
- La app, el enlace compartido y el PDF dicen lo mismo con los mismos colores.

## Colors

Los colores del logo de Madeyso llevados a un registro de informe: un verde muy oscuro que sostiene la marca, el verde del logo como regla y ruta, y el rojo reservado.

### Primary
- **Verde profundo** (`verde-profundo`): fondo de la apertura, cifras grandes, número de parada, paradas en el mapa y en la franja, botón principal dentro del documento. Su hover es `verde-profundo-hover`.
- **Verde Madeyso** (`verde-madeyso`): la regla de 2 px bajo cada capítulo y sección, la ruta en el mapa, los tramos en marcha de la franja y la pestaña activa. No se usa para texto sobre blanco.
- **Verde tinta** (`verde-tinta`): el mismo verde con contraste suficiente para texto, enlaces en hover, barras de ranking, el anillo de foco y los cambios a la baja. Es el `--accent` de la app dentro de `.memoria`.

### Secondary
- **Rojo Madeyso** (`rojo-madeyso`): la parada donde la unidad estuvo más tiempo (marcador, segmento de la franja, número y etiqueta «Más tiempo») y los cambios al alza en incidencias. Su fondo es **Rojo lavado** (`rojo-lavado`), para la bandera y la fila de la parada más larga.

### Tertiary
- **Lima** (`lima`): solo detalles sobre la apertura: el anillo de foco, el ícono del aviso de solo lectura y el filete de la apertura en el PDF.

### Neutral
- **Papel** (`papel`): fondo del documento y de la placa del logo.
- **Tinta** (`tinta`): texto principal y la regla de 1 px bajo los encabezados de tabla y sobre los totales.
- **Tinta 2** (`tinta-2`): texto secundario, pestañas inactivas, introducciones.
- **Tinta 3** (`tinta-3`): rótulos de cifras, encabezados de tabla, direcciones, pies de lámina.
- **Regla** (`regla`) y **Regla suave** (`regla-suave`): la primera sobre cada cifra y bajo las pestañas; la segunda entre filas y como fondo de la lámina y la franja.
- **Lavado verde** (`lavado-verde`): la barra de filtros y las insignias de las pestañas. **Hover verde** (`hover-verde`) para filas y botones al pasar.
- **Tinta de apertura** (`tinta-apertura`): subtítulo y enlace de regreso sobre el verde profundo.

### Named Rules
**The Rojo Reservado Rule.** El rojo marca una sola cosa por recorrido: dónde estuvo más tiempo la unidad. Fuera de eso, solo alertas y cambios al alza en incidencias.

**The Un Solo Oscuro Rule.** El verde profundo como fondo de superficie existe solo en la apertura. En el documento aparece en piezas pequeñas (cifras, marcadores, bloques de parada, el botón principal); la superficie es papel blanco.

**The Tres Medios Rule.** La pantalla, el PDF (`routeReportPdf.js`, colores en RGB) y la lámina del mapa (`routeImage.js`) usan los mismos valores. Un color que cambia aquí cambia en los tres.

## Typography

**Display Font:** Spectral 500 y 600 (con Georgia, Times New Roman)
**Body Font:** Public Sans variable (con Segoe UI, system-ui)

**Character:** Una serif de informe para lo que se lee como titular o como cifra, y una sans pública y sobria para todo lo demás, siempre con números tabulares para que las columnas cuadren.

### Hierarchy
- **Display** (Spectral 500, clamp 26 a 42 px, 1.08): el título del reporte en la apertura.
- **Headline** (Spectral 600, clamp 22 a 30 px, 1.15): el encabezado de cada capítulo, la unidad y su placa; los nombres de la lista de reportes van a 20 px.
- **Title** (Spectral 600, 22 px): títulos de sección con regla verde y el estado vacío.
- **Figure** (Spectral 500, clamp 26 a 34 px en capítulos, 30 a 40 px en semanales, verde profundo): cifras clave, siempre debajo de su rótulo.
- **Body** (Public Sans 400, 14 a 15 px, tabular): tablas, banderas, introducciones a 70ch como máximo.
- **Label** (Public Sans 400, 13 px, tinta 3): rótulos de cifras, pies de lámina, metadatos. Encabezados de tabla a 12 px, peso 600. Sin mayúsculas sostenidas.

### Named Rules
**The Rótulo Literal Rule.** Cada cifra lleva encima su rótulo en palabras llanas («Recorrido», «Detenido», «En marcha»), sin íconos que lo sustituyan: dentro de `.memoria` los íconos de las cifras se ocultan.

**The Serif Para Leer Rule.** Spectral solo en títulos y cifras. Rótulos, tablas, botones y filtros van en Public Sans.

## Layout

Una columna de lectura de 1180 px como máximo, centrada, con márgenes laterales `clamp(16px, 4vw, 56px)`. La apertura es una rejilla de tres partes: placa del logo, título y acciones a la derecha. Bajo ella, las pestañas y, en la parte privada, la barra de filtros sobre lavado verde.

El documento apila capítulos con 48 px entre ellos (36 px en teléfono). Cada capítulo es una rejilla de dos columnas: la lámina del mapa hasta 760 px (proporción 760:400) y una columna lateral de al menos 240 px con cuatro cifras en dos columnas y la bandera de la parada más larga; debajo, la franja de la jornada y la tabla de paradas a todo el ancho. Con más de un recorrido, un índice «Unidades en este reporte» con totales precede al primer capítulo.

Semanales e infracciones usan secciones con regla verde y una rejilla automática de piezas de al menos 340 px, con 24 por 40 px de separación.

En teléfono (820 px o menos) la apertura pasa a una columna con el logo a 150 px, la lámina a 4:3, el capítulo a una columna, y las tablas de paradas y el índice se apilan en bloques por fila con su rótulo encima de cada valor, sin desplazamiento lateral. Al imprimir se ocultan filtros, acciones y la barra de la app.

## Elevation & Depth

Plano. No hay sombras de elevación: la profundidad se da con el contraste entre la apertura oscura y el papel, con reglas de 1 y 2 px y con lavados de color (verde para filtros, rojo para la parada más larga). Las únicas sombras del sistema son filetes funcionales: el anillo blanco de 1 px que separa los segmentos de parada en la franja y el contorno de 1 px de los puntos de la leyenda.

### Named Rules
**The Sin Tarjetas Rule.** Dentro de `.memoria` las tarjetas de la app pierden borde, radio y fondo. Una pieza se separa de otra por una regla y por espacio, nunca por una caja con sombra.

## Shapes

Esquinas apenas suavizadas: 4 px en botones, placa del logo, campos, bandera y filas enlazadas; 3 px en la lámina del mapa; 2 px en la franja de la jornada; 0 en barras de ranking y marcos de tabla. Lo redondo queda para los marcadores: paradas en círculo numerado, salida en anillo, llegada en cuadrado con centro blanco. El tramo en marcha en la franja es una línea más delgada (9 px recortados arriba y abajo) que el bloque de una parada.

## Components

### Apertura
Banda verde profundo a todo el ancho con el logo de Madeyso sobre una placa blanca (150 a 236 px de ancho), el enlace «← Reportes» en tinta de apertura, el título en display y el subtítulo con periodo y totales. En un enlace compartido no hay barra de la app: la apertura lleva la marca y el aviso «Solo lectura · vence…».

### Buttons
- **Shape:** esquinas de 4 px, 38 px de alto sobre la apertura.
- **Principal sobre la apertura:** fondo blanco, texto verde profundo, peso 600; hover `#e3f1e9`.
- **Secundario sobre la apertura:** transparente, texto blanco, contorno tinta de apertura al 55 %; hover verde profundo hover.
- **Principal en el documento:** verde profundo con texto blanco; hover verde profundo hover.
- **Focus:** anillo de 2 px en lima sobre la apertura y en verde tinta sobre el papel.

### Pestañas
Fondo blanco con regla inferior, 46 px de alto, 14 px, tinta 2. La activa toma una regla inferior de 3 px en verde Madeyso y texto tinta.

### Inputs / Fields
En la barra de filtros: fondo blanco, esquinas de 4 px, sobre el lavado verde. Los atajos de fecha («Hoy», «Ayer», «Últimos 7 días») tienen la misma forma.

### Cifra
Regla superior de 1 px, rótulo en label tinta 3 y valor en Spectral verde profundo, sin unidad separada del número. En los semanales puede llevar debajo el cambio frente al reporte anterior: al alza en rojo, a la baja en verde tinta (son incidencias, subir es peor).

### Lámina del mapa
Imagen satelital capturada a 760 por 400 con la ruta en verde Madeyso sobre casing blanco, paradas numeradas en verde profundo y la más larga en rojo, más grande (radio 13 frente a 11). Debajo, un pie con la leyenda de salida, llegada, parada y «Donde estuvo más tiempo». Sin captura, un recuadro con borde punteado y el texto explicativo.

### Franja de la jornada
Barra de 26 px de la salida a la llegada en proporción al tiempo: tramos en marcha como línea verde Madeyso, paradas como bloques verde profundo con su número en blanco, la más larga en rojo. Eje con la hora de salida y de llegada.

### Tabla de paradas
Encabezados de 12 px peso 600 sobre una regla de tinta de 1 px; filas de 10 por 12 px con regla suave; número de parada en verde profundo peso 700; lugar en peso 600 con la dirección en 12.5 px debajo; columnas numéricas alineadas a la derecha. La parada más larga se lava en rojo y lleva la etiqueta «Más tiempo». El mismo lenguaje sirve al índice de unidades, con una fila de totales sobre regla de tinta.

### Bandera de la parada más larga
Lavado rojo, esquinas de 4 px, 12 por 14 px, ícono de bandera en rojo y el texto «Donde estuvo más tiempo: LUGAR, duración (parada n)».

### Lista de reportes
Filas sobre una regla de tinta: nombre en Spectral 600 de 20 px, metadatos en label y cifras clave a la derecha en peso 650. Al pasar, el nombre se subraya en verde tinta.

### PDF tamaño carta
`routeReportPdf.js` reproduce la apertura, los capítulos, la franja y la tabla con los mismos colores en RGB y las mismas familias en TTF (`public/fonts/pdf`): Spectral 500 y 600, Public Sans 400, 600 y 700. Con varios recorridos, la portada lleva el índice.

## Do's and Don'ts

### Do:
- **Do** dejar el registro de informe (apertura, capítulos, lámina) dentro de `.memoria`; la app de operación usa la misma paleta y tipos, sin aperturas oscuras.
- **Do** separar piezas con reglas de 1 px (`regla`) y capítulos con una regla de 2 px en verde Madeyso.
- **Do** poner cada cifra en Spectral verde profundo bajo su rótulo literal en Public Sans de 13 px.
- **Do** usar números tabulares en todo el documento y alinear a la derecha las columnas numéricas.
- **Do** cambiar un color a la vez en la hoja de estilos, el PDF y la lámina del mapa.
- **Do** apilar las tablas en bloques por fila en teléfono en lugar de dar desplazamiento lateral.

### Don't:
- **Don't** usar tarjetas con sombra ni cuadrículas de tarjetas de cifras al estilo tablero SaaS.
- **Don't** usar el rojo para nada que no sea la parada más larga, las alertas o un cambio al alza en incidencias.
- **Don't** usar el verde Madeyso (`verde-madeyso`) para texto sobre blanco; para texto va el verde tinta.
- **Don't** llevar el verde profundo como fondo de una superficie o banda fuera de la apertura, ni la lima fuera de ella.
- **Don't** poner el logo directamente sobre el verde: siempre sobre su placa blanca.
