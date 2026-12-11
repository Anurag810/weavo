/**
 * Labelled form field wrapper for tool panels and JSON schemas.
 */
export function Field({ label, children, className = "", ...props }) {
  return (
    <label className={["weavo-field", className].filter(Boolean).join(" ")} {...props}>
      {label ? <span className="weavo-field-label">{label}</span> : null}
      {children}
    </label>
  );
}

export default Field;
