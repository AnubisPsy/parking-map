// Almacén mínimo de avisos para notificar errores fuera del árbol de un formulario.
// Un aviso puede llevar una acción ("Deshacer") y avisar cuando se cierra a mano.
let toasts = [];
let nextId = 1;
const listeners = new Set();

function emit() {
  listeners.forEach((listener) => listener());
}

export function dismissToast(id) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

/**
 * `duration: null` deja el aviso abierto hasta que quien lo creó lo cierre.
 * @param {string} message
 * @param {{ action?: { label: string, onClick: () => void } | null, onDismiss?: (() => void) | null, duration?: number | null }} [options]
 * @returns {number}
 */
export function showToast(message, { action = null, onDismiss = null, duration = 6000 } = {}) {
  const id = nextId++;
  toasts = [...toasts, { id, message, action, onDismiss }];
  emit();
  if (duration) setTimeout(() => dismissToast(id), duration);
  return id;
}

export function subscribeToasts(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const getToasts = () => toasts;
