import { FileCheck, Clock, Check, X } from 'lucide-react';

export const STATUS_OPTIONS = [
  { value: 'present', label: 'Présent', icon: Check },
  { value: 'late', label: 'Retard', icon: Clock },
  { value: 'absent', label: 'Absent', icon: X },
  { value: 'excused', label: 'Excusé', icon: FileCheck },
];

export default function AttendanceStatusControl({ value, onChange, disabled = false, name }) {
  return (
    <div className="status-control" role="group" aria-label={`Statut de présence${name ? ` de ${name}` : ''}`}>
      {STATUS_OPTIONS.map((option) => {
        const Icon = option.icon;
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            className={`status-option opt-${option.value} ${active ? 'is-active' : ''}`}
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            disabled={disabled}
            title={option.label}
          >
            <Icon size={14} strokeWidth={2.6} aria-hidden="true" />
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
