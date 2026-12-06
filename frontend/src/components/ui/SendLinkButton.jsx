import { Send } from 'lucide-react';

// "Enviar…" abre el menú de compartir del sistema (WhatsApp, correo…). Solo aparece
// donde el navegador lo ofrece, sobre todo en el teléfono.
export default function SendLinkButton({ url, title }) {
  if (typeof navigator === 'undefined' || !navigator.share) return null;
  function send() {
    // Cancelar el menú no es un error
    navigator.share({ title, url }).catch(() => {});
  }
  return (
    <button onClick={send} className="btn btn-secondary">
      <Send size={14} /> Enviar…
    </button>
  );
}
