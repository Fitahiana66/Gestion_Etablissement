import { formatRate, rateTone } from '../utils/format.js';

export default function RatePill({ rate }) {
  if (rate === null || rate === undefined) {
    return <span className="muted">—</span>;
  }
  return <span className={`rate-pill rate-${rateTone(rate)}`}>{formatRate(rate)}</span>;
}
