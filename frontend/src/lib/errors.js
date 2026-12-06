import { ApiError } from '../api/index';

// Los mensajes propios (del servidor o de la lectura del Excel) ya están en español y
// dicen qué pasó; los de librerías o del navegador ("Failed to fetch", "Too big: …",
// "Cannot read properties…") no le sirven a quien usa la app.
const looksSpanish = (text) => /[áéíóúñ¿¡]|\b(el|la|los|las|no|un|una|de|del|se|sin|hay)\b/i.test(text);

/**
 * Un error explicado: `message` para cualquiera y `detail` con el texto técnico
 * (se muestra plegado bajo "Detalles").
 * @param {unknown} err
 * @param {string} [fallback] qué decir cuando el error no se explica solo
 * @returns {{ message: string, detail: string | null }}
 */
export function explainError(err, fallback = 'Algo salió mal. Intenta de nuevo.') {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  if (err instanceof ApiError) {
    if (err.status === null) {
      return { message: 'No hay conexión con el servidor. Revisa tu conexión y vuelve a intentar.', detail: null };
    }
    if (err.status === 413) {
      return { message: 'El archivo es demasiado grande para guardarlo. Prueba con uno más pequeño o divídelo.', detail: null };
    }
    if (err.status >= 500) {
      return { message: 'El servidor tuvo un problema. Intenta de nuevo en un momento.', detail: raw || null };
    }
    if (/formato inesperado/.test(raw)) {
      return { message: 'Los datos llegaron incompletos. Recarga la página e intenta de nuevo.', detail: raw };
    }
  }
  if (raw && looksSpanish(raw)) return { message: raw, detail: null };
  return { message: fallback, detail: raw || null };
}
