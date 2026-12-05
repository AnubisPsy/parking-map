import { Clock, Link2Off } from 'lucide-react';
import { SharedHeader } from './AppHeader';
import { FullPageMessage } from './States';

// Enlace compartido vencido (410) o inexistente (404). Quien lo abre no tiene acceso
// a la aplicación: el siguiente paso es pedir otro a quien se lo envió.
const MESSAGES = {
  expired: {
    Icon: Clock,
    title: 'Enlace expirado',
    desc: 'Los enlaces compartidos dejan de funcionar al terminar su vigencia.',
  },
  missing: {
    Icon: Link2Off,
    title: 'Enlace no encontrado',
    desc: 'Puede que lo hayan eliminado o que no se copiara completo.',
  },
};

export default function LinkMessage({ expired = false }) {
  const { Icon, title, desc } = MESSAGES[expired ? 'expired' : 'missing'];
  return (
    <FullPageMessage header={<SharedHeader />}>
      <Icon size={36} color="var(--ink-3)" aria-hidden="true" />
      <h1 className="page-title">{title}</h1>
      <p className="muted">{desc}</p>
      <p className="message-next">Pide a quien te lo envió un enlace nuevo.</p>
    </FullPageMessage>
  );
}
