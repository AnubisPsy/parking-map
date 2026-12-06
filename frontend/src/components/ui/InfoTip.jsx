import { useId, useState } from 'react';
import { Info } from 'lucide-react';

// Definición breve de un término ("¿qué es Ralentís?"). Se abre al pasar el ratón, con el
// teclado o con un toque, y se cierra al salir, con Escape o al tocar fuera.
export default function InfoTip({ term, children }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="info-tip" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        className="info-tip-btn"
        aria-label={`Qué significa «${term}»`}
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onClick={() => setOpen(true)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}
      >
        <Info size={13} aria-hidden="true" />
      </button>
      {open && <span id={id} role="tooltip" className="info-tip-text">{children}</span>}
    </span>
  );
}
