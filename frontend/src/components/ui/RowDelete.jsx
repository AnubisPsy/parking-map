import { useState } from 'react';
import { MoreHorizontal, Trash2 } from 'lucide-react';

const touch = typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches;

// Botón de borrar de una fila. Con ratón es la papelera que aparece al pasar por la
// fila. En pantallas táctiles queda tras "…": un toque en falso junto a la flecha o la
// casilla no borra nada; hay que abrir "…" y elegir "Eliminar".
export default function RowDelete({ label, onDelete, title = 'Eliminar', style }) {
  const [open, setOpen] = useState(false);

  if (!touch) {
    return (
      <button onClick={onDelete} className="icon-btn icon-btn-danger hover-reveal" style={style} aria-label={label} title={title}>
        <Trash2 size={14} />
      </button>
    );
  }

  if (open) {
    return (
      <button
        autoFocus
        onClick={() => { setOpen(false); onDelete(); }}
        onBlur={() => setOpen(false)}
        className="btn btn-danger row-delete-confirm"
        style={style}
        aria-label={label}
      >
        <Trash2 size={14} /> Eliminar
      </button>
    );
  }

  return (
    <button onClick={() => setOpen(true)} className="icon-btn" style={style} aria-label={`Más acciones: ${label.replace(/^Eliminar /, '')}`} aria-expanded={false}>
      <MoreHorizontal size={16} />
    </button>
  );
}
