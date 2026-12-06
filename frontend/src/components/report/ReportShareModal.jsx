import { useState } from 'react';
import { Check, CheckCircle2, Copy, Loader2 } from 'lucide-react';
import { useCreateShareLink } from '../../api/queries';
import { copyToClipboard } from '../../lib/clipboard';
import Modal from '../ui/Modal';
import ShareDuration, { DEFAULT_SHARE_MINUTES } from '../ui/ShareDuration';
import { ErrorNotice } from '../ui/States';
import SendLinkButton from '../ui/SendLinkButton';

export default function ReportShareModal({ reportId, title, onClose }) {
  const [mins, setMins] = useState(DEFAULT_SHARE_MINUTES);
  const [link, setLink] = useState('');
  const [copied, setCopied] = useState(false);
  const createLink = useCreateShareLink();

  function handleCreate() {
    createLink.mutate(
      { report_id: reportId, expires_in_minutes: mins },
      { onSuccess: (res) => setLink(`${window.location.origin}/report/${res.token}`) },
    );
  }

  function handleCopy() {
    copyToClipboard(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (link) {
    return (
      <Modal
        title="Enlace listo"
        onClose={onClose}
        footer={(
          <>
            <SendLinkButton url={link} title={title} />
            <button onClick={handleCopy} className="btn btn-primary" data-autofocus>
              {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copiado' : 'Copiar enlace'}
            </button>
          </>
        )}
      >
        <div className="stack" style={{ gap: 10 }}>
          <p role="status" className="status status-active"><CheckCircle2 size={15} /> Enlace generado</p>
          <input readOnly value={link} aria-label="Enlace generado" className="input" />
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      title={title}
      description="Crea un enlace de solo lectura con una copia de este reporte."
      onClose={onClose}
      footer={(
        <>
          <button onClick={onClose} className="btn btn-secondary">Cancelar</button>
          <button onClick={handleCreate} disabled={createLink.isPending} className="btn btn-primary">
            {createLink.isPending && <Loader2 size={14} className="spin" />}
            Generar enlace
          </button>
        </>
      )}
    >
      <div className="stack">
        <ShareDuration value={mins} onChange={setMins} />
        <ErrorNotice error={createLink.error} fallback="No se pudo crear el enlace. Intenta de nuevo." />
      </div>
    </Modal>
  );
}
