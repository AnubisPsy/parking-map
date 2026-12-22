# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Supervisor de flota** (confirmado): trabaja en computadora. Importa los Excel del sistema GPS, revisa qué hizo cada unidad, dónde se detuvo y cuánto tiempo, prepara los reportes semanales y comparte enlaces con gerencia.
- **Gerencia** (confirmado): abre en el teléfono, muchas veces fuera de la oficina, los enlaces de solo lectura (mapa, recorridos, reportes) que le envía el supervisor.

Ambos usos pesan por igual: la interfaz debe funcionar completa en escritorio y en teléfono.

## Product Purpose

Convertir los Excel del sistema GPS de la flota en algo que se pueda revisar y compartir: dónde se estacionó cada unidad, qué ruta hizo y en qué orden, cuánto tiempo estuvo detenida, y los reportes semanales y de infracciones. Funciona cuando el supervisor puede responder «¿qué hicieron mis unidades ayer?» en minutos y mandar a gerencia un enlace que se entiende sin explicación.

## Positioning

No reemplaza la plataforma del proveedor de GPS: toma sus exportaciones y las vuelve un expediente propio de la empresa, con la ruta reproducible en el tiempo, las paradas ubicadas respecto a las sucursales y enlaces de solo lectura que vencen.

## Operating Context

- Flota en La Ceiba, Honduras y alrededores. Sucursales: CARACAS, CENTRO, DIXON, GIBSON, MUELLE, SATUYE, TOCOA.
- Entrada: un Excel por recorrido con dos hojas, «Rastro» (puntos GPS) y «Estacionamientos» (paradas); un Excel semanal (ralentís, caídas de voltaje, sin salida de yarda, salidas tardías); un Excel de infracciones.
- El servidor corre en la red local (puerto 4040) y guarda los datos en archivos JSON.
- Idioma: español, formatos es-MX (fechas, horas, números).

## Capabilities and Constraints

- Mapa de estacionamientos agrupables por unidad, fecha, sucursal o fecha + unidad, con filtros de fechas.
- Recorridos GPS: ruta en el mapa, reproductor con velocidad, seguimiento de la unidad, atajos de teclado, días marcados, tabla de paradas con lugar, exportación a Excel.
- Reporte de recorridos por unidad (ruta en el mapa, cifras y paradas) en la app, en enlace compartido y en PDF tamaño carta.
- Reportes semanales y de infracciones con cifras clave, comparación con el reporte anterior, rankings y tablas.
- Compartir enlaces de solo lectura con vencimiento (mapa, recorridos, reporte) y lista «Mis enlaces».
- Eliminar con «Deshacer».
- Sin inicio de sesión (decisión del usuario): no agregar login.
- Stack existente: React 18 + Vite, Leaflet (react-leaflet), TanStack Query, backend Express.

## Brand Commitments

Esta versión (rama `feature/rastreo-gps`) lleva la marca de la empresa, Madeyso Ferretería (confirmado por el usuario): primero en los reportes (en la app, en los enlaces compartidos y en PDF) y después también en Mapa y Recorridos, con sus vistas compartidas.

- Logo: `logo-madeyso.png`. Palabra «MADEYSO» en verde, la última O en verde lima, «FERRETERIA» en negro, el lema «HAZLO BIEN, HAZLO MEJOR» en blanco sobre una pastilla roja y el sello rojo «Do it Best».
- Colores: los del logo (verde, verde lima, negro, rojo).
- Tono pedido: serio pero elegante.

## Evidence on Hand

- Datos reales de la flota en `backend/data/` (no versionados, privados): no publicarlos ni copiarlos a capturas compartidas.
- No hay clientes, métricas ni testimonios: no inventarlos.

## Product Principles

1. La pregunta del día manda: qué hizo cada unidad, dónde y cuánto tiempo.
2. Lugar antes que coordenadas; hora local antes que formato técnico.
3. Lo que se comparte se entiende solo: dice qué es, de quién y cuándo vence.
4. Nada se pierde por un toque: borrar se puede deshacer.
5. Escritorio y teléfono son ciudadanos de primera.

## Accessibility & Inclusion

Uso con teclado completo (incluido el reproductor), objetivos táctiles de al menos 36 px, contraste suficiente sobre imagen satelital, y la identidad de cada unidad nunca solo por color.
