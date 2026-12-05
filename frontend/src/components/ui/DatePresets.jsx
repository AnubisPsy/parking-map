import { localDateKey } from '../../lib/parkingGroups';

// Atajos para los rangos más pedidos; el seleccionado se marca si el rango coincide
function presets() {
  const now = new Date();
  const day = (offset) => localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset));
  return [
    { label: 'Hoy', from: day(0), to: day(0) },
    { label: 'Ayer', from: day(1), to: day(1) },
    { label: 'Últimos 7 días', from: day(6), to: day(0) },
  ];
}

export default function DatePresets({ from, to, onChange }) {
  return (
    <div className="date-presets" role="group" aria-label="Rangos rápidos">
      {presets().map((p) => (
        <button
          key={p.label}
          type="button"
          onClick={() => onChange(p.from, p.to)}
          aria-pressed={from === p.from && to === p.to}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}
