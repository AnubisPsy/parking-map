import { Link, NavLink } from 'react-router-dom';
import { BarChart2, Eye, Map as MapIcon, Route } from 'lucide-react';
import { formatDateTime } from '../../lib/format';

export function Brand({ asLink = true }) {
  const content = (
    <>
      {/* El mismo pin que marca cada parada en el mapa */}
      <svg className="brand-mark" width="24" height="30" viewBox="-2 -2 32 40" aria-hidden="true">
        <path d="M14 0C6.268 0 0 6.268 0 14c0 9.9 12.43 21.49 12.96 22.01a1.4 1.4 0 002.08 0C15.57 35.49 28 23.9 28 14 28 6.268 21.732 0 14 0z" fill="var(--accent)" />
        <circle cx="14" cy="14" r="9" fill="white" />
        <text x="14" y="18.8" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="13.5" fontWeight="700" fill="var(--accent)">P</text>
      </svg>
      <span className="brand-name">Parking Map</span>
    </>
  );
  return asLink
    ? <Link to="/" className="brand">{content}</Link>
    : <span className="brand">{content}</span>;
}

// Encabezado de la aplicación privada: marca, secciones y acciones de la página
export default function AppHeader({ children }) {
  return (
    <header className="app-header">
      <Brand />
      <nav className="app-nav" aria-label="Secciones">
        <NavLink to="/" end><MapIcon size={15} /> Mapa</NavLink>
        <NavLink to="/recorridos"><Route size={15} /> Recorridos</NavLink>
        <NavLink to="/reports"><BarChart2 size={15} /> Reportes</NavLink>
      </nav>
      {children && <div className="header-actions">{children}</div>}
    </header>
  );
}

// Encabezado de las vistas compartidas: sin navegación hacia la parte privada,
// solo entre las secciones del mismo enlace (`nav`)
// "hoy, 15:22", "mañana, 15:22" o la fecha completa: cuándo deja de abrir el enlace
export function expiryText(iso, now = new Date()) {
  const d = new Date(iso);
  const days = Math.round((new Date(d.toDateString()) - new Date(now.toDateString())) / 86400000);
  const time = d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false });
  if (days === 0) return `hoy, ${time}`;
  if (days === 1) return `mañana, ${time}`;
  return `el ${formatDateTime(iso)}`;
}

// Aviso de toda vista compartida: es de solo lectura y cuándo vence. Siempre visible,
// también en el teléfono, para que quien lo recibe sepa qué tiene en las manos.
export function ShareNote({ expiresAt }) {
  return (
    <p className="header-note share-note">
      <Eye size={13} aria-hidden="true" />
      <span>Solo lectura{expiresAt && <> · vence {expiryText(expiresAt)}</>}</span>
    </p>
  );
}

export function SharedHeader({ nav, children }) {
  return (
    <header className="app-header">
      <Brand asLink={false} />
      {nav && (
        <nav className="app-nav" aria-label="Secciones">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink key={label} to={to} end><Icon size={15} /> {label}</NavLink>
          ))}
        </nav>
      )}
      <div className="header-actions">{children}</div>
    </header>
  );
}

// Secciones de un mapa compartido; conservan las fechas y la agrupación del enlace
export function sharedMapNav(token, search) {
  return [
    { to: `/map/${token}${search}`, label: 'Mapa', icon: MapIcon },
    { to: `/map/${token}/recorridos${search}`, label: 'Recorridos', icon: Route },
  ];
}
