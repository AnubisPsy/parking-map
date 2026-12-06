import { useCallback, useState } from 'react';

// Preferencias que el navegador recuerda entre visitas (agrupación, tipo de mapa, velocidad).
// Si el almacenamiento no está disponible (modo privado estricto), se usa el valor por defecto.
const PREFIX = 'parking-map:';

export function readPref(key, fallback, isValid = () => true) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw == null) return fallback;
    const value = JSON.parse(raw);
    return isValid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

export function writePref(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Sin almacenamiento la preferencia dura lo que la página
  }
}

export function usePref(key, fallback, isValid) {
  const [value, setValue] = useState(() => readPref(key, fallback, isValid));
  const set = useCallback((next) => {
    setValue(next);
    writePref(key, next);
  }, [key]);
  return [value, set];
}
