export const STATUS_META = {
  present: { label: 'Présent', plural: 'Présents', color: '#0E9F6E', bg: '#E7F8F1', soft: '#D5F3E7' },
  late: { label: 'Retard', plural: 'Retards', color: '#D97706', bg: '#FEF3E2', soft: '#FCE7C8' },
  absent: { label: 'Absent', plural: 'Absents', color: '#DC2626', bg: '#FDECEC', soft: '#FAD6D6' },
  excused: { label: 'Excusé', plural: 'Excusés', color: '#2563EB', bg: '#EAF1FE', soft: '#D6E4FD' },
};

export const ENTITY_META = {
  student: { singular: 'Élève', plural: 'Élèves', badge: 'Élève' },
  staff: { singular: 'Personnel', plural: 'Personnel', badge: 'Personnel' },
  trainee: { singular: 'Participant', plural: 'Participants', badge: 'Participant' },
};

export const FORMATION_STATUS = {
  en_cours: { label: 'En cours', className: 'badge-teal' },
  a_venir: { label: 'À venir', className: 'badge-amber' },
  terminee: { label: 'Terminée', className: 'badge-slate' },
};

const MONTHS_LONG = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
];
const MONTHS_SHORT = [
  'janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin',
  'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.',
];
const DAYS_LONG = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

function parseISO(iso) {
  if (!iso) return null;
  const d = new Date(`${String(iso).slice(0, 10)}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function toISODate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayISO() {
  return toISODate(new Date());
}

export function shiftISODate(iso, days) {
  const d = parseISO(iso) || new Date();
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function formatLongDate(iso) {
  const d = parseISO(iso);
  if (!d) return '—';
  return `${DAYS_LONG[d.getDay()]} ${d.getDate()} ${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDate(iso) {
  const d = parseISO(iso);
  if (!d) return '—';
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatShortDate(iso) {
  const d = parseISO(iso);
  if (!d) return '—';
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

export function formatDateRange(start, end) {
  if (!start && !end) return 'Dates non définies';
  if (start && !end) return `Dès le ${formatShortDate(start)}`;
  if (!start && end) return `Jusqu’au ${formatShortDate(end)}`;
  return `${formatShortDate(start)} → ${formatShortDate(end)}`;
}

export function fullName(person) {
  if (!person) return '';
  return `${person.firstName || ''} ${person.lastName || ''}`.trim();
}

export function initials(person) {
  if (!person) return '?';
  const first = person.firstName || person.fullName?.split(' ')[0] || '';
  const last = person.lastName || person.fullName?.split(' ').slice(-1)[0] || '';
  const letters = `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
  return letters || '?';
}

export function hashTone(value) {
  const str = String(value || '');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) hash = (hash * 31 + str.charCodeAt(i)) % 9973;
  return hash % 6;
}

export function formatRate(rate) {
  if (rate === null || rate === undefined) return '—';
  const value = Number(rate);
  if (Number.isNaN(value)) return '—';
  return `${Number.isInteger(value) ? value : value.toFixed(1).replace('.', ',')} %`;
}

export function formatTime(value) {
  if (!value) return '—';
  const match = /(\d{2}):(\d{2})/.exec(String(value));
  return match ? `${match[1]}:${match[2]}` : '—';
}

export function rateTone(rate) {
  if (rate === null || rate === undefined) return 'none';
  if (rate >= 90) return 'high';
  if (rate >= 75) return 'mid';
  return 'low';
}
