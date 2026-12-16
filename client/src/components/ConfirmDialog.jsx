import { AlertTriangle, Loader2 } from 'lucide-react';
import Modal from './Modal.jsx';

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Supprimer',
  cancelLabel = 'Annuler',
  loading = false,
  onConfirm,
  onClose,
}) {
  return (
    <Modal open={open} title={title} onClose={loading ? undefined : onClose} size="sm">
      <div className="modal-body">
        <div className="confirm-content">
          <span className="confirm-icon">
            <AlertTriangle size={22} />
          </span>
          <p>{message}</p>
        </div>
      </div>
      <div className="modal-foot">
        <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
          {cancelLabel}
        </button>
        <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={loading}>
          {loading && <Loader2 size={16} className="spin" />}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
