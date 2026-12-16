import { hashTone, initials } from '../utils/format.js';

export default function Avatar({ person, name, size = 'md', className = '' }) {
  const label = name || `${person?.firstName || ''} ${person?.lastName || ''}`.trim();
  const tone = hashTone(label);
  return (
    <span className={`avatar avatar-${size} avatar-tone-${tone} ${className}`} aria-hidden="true">
      {name ? initials({ fullName: name }) : initials(person || { fullName: label })}
    </span>
  );
}
