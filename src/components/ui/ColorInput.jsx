import { Field } from "./Field.jsx";

const DEFAULT_HEX = "#6366f1";

/**
 * Color swatch + text input for token editing (theme editor, future schema forms).
 */
export function ColorInput({
  label,
  value = "",
  onChange,
  placeholder,
  className = "",
  ...props
}) {
  const hex = value?.startsWith("#") ? value : DEFAULT_HEX;

  const handleChange = (next) => {
    if (typeof onChange === "function") onChange(next);
  };

  return (
    <Field label={label} className={className} {...props}>
      <div className="weavo-color-input-row">
        <input
          type="color"
          className="weavo-color-swatch"
          value={hex}
          onChange={(e) => handleChange(e.target.value)}
          aria-label={label ? `${label} color` : "Color"}
        />
        <input
          className="weavo-field-input"
          type="text"
          value={value}
          placeholder={placeholder}
          onChange={(e) => handleChange(e.target.value)}
        />
      </div>
    </Field>
  );
}

export default ColorInput;
