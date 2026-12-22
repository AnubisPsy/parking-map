import { Link, NavLink } from 'react-router-dom';
import { BarChart2, Eye, Map as MapIcon, Route } from 'lucide-react';
import { formatDateTime } from '../../lib/format';

const LOGO_SRC = '/brand/logo-madeyso.png';

// Logo de la empresa y nombre de la herramienta. `plain`: solo el nombre, para las
// pantallas que ya muestran el logo en grande (los reportes).
export function Brand({ asLink = true, plain = false }) {
  const content = (
    <>
      {!plain && <img className="brand-logo" src={LOGO_SRC} alt="Madeyso Ferretería" width="94" height="32" />}
      <span className="brand-name">Parking Map</span>
    </>
  );
  const className = plain ? 'brand brand-plain' : 'brand';
  return asLink
    ? <Link to="/" className={className}>{content}</Link>
    : <span className={className}>{content}</span>;
}

// Encabezado de la aplicación privada: marca, secciones y acciones de la página
export default function AppHeader({ children, plainBrand = false }) {
  return (
    <header className="app-header">
      <Brand plain={plainBrand} />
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
