export default function Field({ label, required, hint, className = '', children }) {
  return (
    <label className={`field ${className}`}>
      <span className="field-label">
        {label}
        {required && <em>*</em>}
      </span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}
