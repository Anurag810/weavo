/**
 * Props each renderer component accepts, taken from the component source in
 * src/components/. Pure JS (no React), so Node-side WeavoAI code can use it.
 *
 * Values describe the prop type. Only enumerations confirmed in the source or
 * styles are listed as "a|b|c"; other values are described in words.
 *
 * Global attributes (see GLOBAL_PROPS and aria-*, data-* below) are accepted on
 * every component. Event handlers belong in `listeners`, not `props`.
 */

export const GLOBAL_PROPS = new Set(["id", "className", "style", "role", "title", "tabIndex", "listeners"]);

export function isGlobalProp(name) {
  return GLOBAL_PROPS.has(name) || name.startsWith("aria-") || name.startsWith("data-");
}

export const COMPONENT_PROPS = {
  // ---- layouts (withWeavoStyles wrappers) ----
  Page: { columns: "number (grid columns)" },
  Header: { direction: "row|column" },
  Footer: { direction: "row|column" },
  Sidebar: {},
  Main: { direction: "row|column" },
  Section: { direction: "row|column" },
  Container: { direction: "row|column" },
  Navbar: { items: "array of { label, href }", activeIndex: "number" },

  // ---- ui ----
  Card: { direction: "row|column" },
  "Card.Header": { direction: "row|column" },
  "Card.Body": { direction: "row|column" },
  "Card.Footer": { direction: "row|column" },
  List: {},
  ListItem: {},
  Badge: { variant: "string" },
  Button: {
    label: "string (used when there are no children)",
    variant: "primary|secondary|success|danger|default",
    size: "string",
    type: "button|submit|reset",
    disabled: "boolean",
  },
  Input: {
    type: "text|email|password|number|search|tel|url",
    placeholder: "string",
    name: "string",
    value: "string",
    defaultValue: "string",
    required: "boolean",
    disabled: "boolean",
  },
  Field: { label: "string" },
  ColorInput: { label: "string", value: "string (hex color)", placeholder: "string" },
  Radio: { label: "string", name: "string", value: "string", checked: "boolean", disabled: "boolean" },
  RadioGroup: {
    name: "string",
    options: "array of { value, label }",
    defaultValue: "string",
    direction: "row|column",
  },
  Spinner: { size: "string", direction: "row|column" },
  Icon: { name: "Lucide icon name", size: "number", iconColor: "string" },
  Tooltip: { content: "string", position: "string" },
  Tabs: { defaultIndex: "number" },
  "Tabs.TabList": {},
  "Tabs.Tab": {},
  "Tabs.TabPanel": {},
  Accordion: { allowMultiple: "boolean", defaultIndex: "number or array of numbers" },
  "Accordion.Item": {},
  "Accordion.Header": {},
  "Accordion.Panel": {},
  ProgressBar: { value: "number 0-100", size: "string", variant: "string", speed: "string" },
  Modal: { defaultOpen: "boolean", size: "string", speed: "string" },
  "Modal.Header": {},
  "Modal.Body": {},
  "Modal.Footer": {},
  Table: {},
  "Table.Header": {},
  "Table.Row": {},
  "Table.Footer": {},
  "Table.Cell": { colSpan: "number" },
  Panel: { title: "string", as: "string (HTML tag, e.g. section)", titleClassName: "string" },
};
