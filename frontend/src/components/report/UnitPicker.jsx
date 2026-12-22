import { useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';

// "Todas las unidades", "V-07, V-12" o "5 unidades"
function pickerLabel(value) {
  if (value.length === 0) return 'Todas las unidades';
  if (value.length <= 3) return value.join(', ');
  return `${value.length} unidades`;
}

// Elegir una o varias unidades para el reporte (por ejemplo, las volquetas que pidieron).
// `value`: las unidades marcadas; vacío quiere decir todas.
// `names`: placa o nombre de cada unidad, si el GPS lo trae.
export default function UnitPicker({ units, names = {}, value, onChange }) {
  const ref = useRef(null);

  // Se cierra al hacer clic fuera o con Escape, como cualquier menú
  useEffect(() => {
    const close = (e) => {
      const el = ref.current;
      if (!el?.open) return;
      if (e.type === 'keydown' ? e.key === 'Escape' : !el.contains(e.target)) {
        el.open = false;
        if (e.type === 'keydown') el.querySelector('summary')?.focus();
      }
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, []);

  const toggle = (unit) => {
    const next = value.includes(unit) ? value.filter((u) => u !== unit) : [...value, unit];
    // Mismo orden que la lista, para que la dirección no cambie según el orden de los clics
    onChange(units.filter((u) => next.includes(u)));
  };

  return (
    <details ref={ref} className="unit-picker">
      <summary className="input input-sm" aria-label={`Unidades: ${pickerLabel(value)}`}>
        <span className="truncate">{pickerLabel(value)}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </summary>
      <div className="unit-picker-panel" role="group" aria-label="Unidades del reporte">
        <div className="unit-picker-head">
          <span className="small muted">{value.length ? `${value.length} de ${units.length} marcadas` : 'Sin marcar: van todas'}</span>
          <button type="button" className="link-btn" onClick={() => onChange([])} disabled={value.length === 0}>
            Todas
          </button>
        </div>
        <ul>
          {units.map((u) => (
            <li key={u}>
              <label className="check-row">
                <input type="checkbox" checked={value.includes(u)} onChange={() => toggle(u)} />
                <span>
                  <strong>{u}</strong>
                  {names[u] && <span className="muted"> · {names[u]}</span>}
                </span>
              </label>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}
