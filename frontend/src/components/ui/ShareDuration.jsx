import { useId } from 'react';

// Vigencia de un enlace compartido: las mismas cuatro opciones en mapa, recorridos y reportes.
// 24 horas por defecto: alcanza para que lo abran al día siguiente.
export const SHARE_DURATIONS = [
  { label: '1 hora', value: 60 },
  { label: '24 horas', value: 1440 },
  { label: '3 días', value: 4320 },
  { label: '7 días', value: 10080 },
];
export const DEFAULT_SHARE_MINUTES = 1440;

export default function ShareDuration({ value, onChange }) {
  const labelId = useId();
  return (
    <div className="field">
      <span id={labelId} className="field-label">Vigencia</span>
      <div className="segmented" role="group" aria-labelledby={labelId}>
        {SHARE_DURATIONS.map((o) => (
          <button key={o.value} type="button" onClick={() => onChange(o.value)} aria-pressed={value === o.value}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
