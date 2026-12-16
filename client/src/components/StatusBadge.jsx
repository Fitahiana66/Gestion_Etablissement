import { STATUS_META } from '../utils/format.js';

export default function StatusBadge({ status, withDot = true }) {
  const meta = status ? STATUS_META[status] : null;
  if (!meta) {
    return (
      <span className="status-badge status-unmarked">
        {withDot && <span className="dot" />}
        Non marqué
      </span>
    );
  }
  return (
    <span className={`status-badge status-${status}`}>
      {withDot && <span className="dot" />}
      {meta.label}
    </span>
  );
}
