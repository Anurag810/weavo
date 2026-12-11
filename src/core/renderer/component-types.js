/**
 * Component types the renderer supports (keys of ComponentMap in src/components/index.jsx).
 *
 * Kept free of React/JSX imports so Node-side code (WeavoAI server validation and
 * prompt building) can use it. If you add or rename a component in
 * src/components/index.jsx, update this list too.
 */
export const COMPONENT_TYPES = new Set([
  // layouts
  "Page",
  "Header",
  "Footer",
  "Sidebar",
  "Main",
  "Section",
  "Container",
  "Navbar",
  // ui
  "Card",
  "List",
  "ListItem",
  "Badge",
  "Button",
  "Input",
  "Radio",
  "RadioGroup",
  "Spinner",
  "Icon",
  "Tooltip",
  "Tabs",
  "Accordion",
  "ProgressBar",
  "Modal",
  "Table",
  "Panel",
  "Field",
  "ColorInput",
  // compound sub-components
  "Card.Header",
  "Card.Body",
  "Card.Footer",
  "Tabs.TabList",
  "Tabs.Tab",
  "Tabs.TabPanel",
  "Accordion.Item",
  "Accordion.Header",
  "Accordion.Panel",
  "Modal.Header",
  "Modal.Body",
  "Modal.Footer",
  "Table.Header",
  "Table.Row",
  "Table.Footer",
  "Table.Cell",
]);
