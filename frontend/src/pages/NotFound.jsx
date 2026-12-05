import { Link } from 'react-router-dom';
import { MapPinOff } from 'lucide-react';
import AppHeader from '../components/ui/AppHeader';
import { FullPageMessage } from '../components/ui/States';

// Cualquier dirección que no corresponde a una página
export default function NotFound() {
  return (
    <FullPageMessage header={<AppHeader />}>
      <MapPinOff size={36} color="var(--ink-3)" aria-hidden="true" />
      <h1 className="page-title">Página no encontrada</h1>
      <p className="muted">La dirección no corresponde a ninguna página. Revisa que esté completa.</p>
      <Link to="/" className="btn btn-primary">Ir al mapa</Link>
    </FullPageMessage>
  );
}
