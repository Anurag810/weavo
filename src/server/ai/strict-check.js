import { COMPONENT_PROPS, isGlobalProp } from "../../core/renderer/component-props.js";

/**
 * Stricter checks for AI-generated schemas, on top of validateSchema.
 * Kept separate so the Playground's own validation behavior does not change.
 *
 *   UNKNOWN_PROP      a prop name the component does not accept
 *   INPUT_NEEDS_LABEL an Input that is not inside a Field with a label (and has no aria-label)
 *
 * @returns {Array<{ path: string, code: string, message: string }>}
 */
export function checkStrictSchema(schema) {
  const errors = [];

  const walk = (node, path, labeled) => {
    if (node == null || typeof node !== "object") return;

    if (Array.isArray(node)) {
      node.forEach((child, i) => walk(child, `${path}[${i}]`, labeled));
      return;
    }

    const type = node.type;
    if (typeof type !== "string" || type === "SchemaRef") return;

    const props = node.props && typeof node.props === "object" && !Array.isArray(node.props) ? node.props : {};
    const allowed = Object.prototype.hasOwnProperty.call(COMPONENT_PROPS, type) ? COMPONENT_PROPS[type] : null;

    if (allowed) {
      const allowedNames = [...Object.keys(allowed), "className", "style"];
      for (const key of Object.keys(props)) {
        if (Object.prototype.hasOwnProperty.call(allowed, key) || isGlobalProp(key)) continue;
        errors.push({
          path: `${path}.props.${key}`,
          code: "UNKNOWN_PROP",
          message: `"${key}" is not a prop of ${type}. Allowed: ${allowedNames.join(", ")}.`,
        });
      }
    }

    if (type === "Input" && !labeled && !props["aria-label"]) {
      errors.push({
        path,
        code: "INPUT_NEEDS_LABEL",
        message: 'Input needs a visible label: wrap it in a Field with props.label, e.g. { "type": "Field", "props": { "label": "Email" }, "children": [{ "type": "Input" }] }.',
      });
    }

    const childLabeled =
      labeled || (type === "Field" && typeof props.label === "string" && props.label.trim() !== "");

    const children = node.children;
    if (Array.isArray(children)) {
      children.forEach((child, i) => walk(child, `${path}.children[${i}]`, childLabeled));
    } else if (children && typeof children === "object") {
      walk(children, `${path}.children`, childLabeled);
    }
  };

  walk(schema, "$", false);
  return errors;
}
