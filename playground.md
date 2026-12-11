# Weavo Playground (Drag-and-Drop Builder)

The Playground is a visual, drag-and-drop builder for Weavo schemas. You assemble a UI from a component palette, edit properties, preview it live, and save it as a real `*.schema.json` page in the active weave. It reuses the same renderer and validator as the production app, so what you build is exactly what ships.

- **Route:** `#/playground` (also linked from the landing navbar)
- **Source:** `src/tools/playground/`
- **Saves to:** `src/app/schemas/{schema-id}.schema.json` + `src/app/weaves/{weave}.weave.json`

---

## Quick start

```bash
# Terminal 1 — API (required for Save / Load)
npm run serve        # http://localhost:3000

# Terminal 2 — app
npm run dev          # http://localhost:5173
```

Open `http://localhost:5173/#/playground`.

1. Drag components from the **Palette** (left) onto the **Canvas** (center) — including **Child Fragment (`SchemaRef`)** under **Composition**.
2. Click a node to select it, then edit it under the **Properties** tab (right). For a **Child Fragment**, pick any child schema (`isChild: true`) from the dropdown.
3. Use **Ask Weavo AI** at the bottom of the right column to generate a new page or refine the current canvas from a plain-English prompt (requires `LLM_API_*` in `.env`).
4. Toggle **Editor | Preview** in the top bar for a full-width live preview with **Desktop / Tablet / Mobile** viewport widths (child `SchemaRef` nodes resolve live from the active weave).
5. Use **File ▾** to load an existing schema, import/export JSON, or clear the canvas, and **Save ▾** to set `schema-id`, title, and optional **Child schema** + parent attachment.
6. Reload and open `#/dev/{schema-id}` to view a saved page schema.

---

## UI layout

```
+------------------------------------------------------------------------+
| Weavo Playground  [Schema]   [ Editor | Preview ]   Undo Redo File ▾ Save ▾ |
+----------+---------------------------+---------------------------------+
| Palette  | Canvas (nestable nodes)   | [Properties | JSON | Data]     |
| Layout   | [Section]                 |                                 |
|  Section |  [Button: Click]  x       |   inspector / JSON / data       |
|  Card    |  [Child Fragment] x       |   (scrolls independently)       |
| UI / ... |                           |---------------------------------|
| Composit.|                           | Ask Weavo AI (pinned bottom)    |
|  Child F.+---------------------------+ [ prompt input ]    [Generate]  |
|          | Validation: errors/warns  |                                 |
+----------+---------------------------+---------------------------------+
```

- **Top bar** — **Editor | Preview** mode toggle, **Undo / Redo**, **File ▾** (Load, Import, Export, Clear), and **Save ▾** popover (`schema-id`, `Title`, `Child schema` + parent attachment).
- **Palette** — components grouped into **Layout**, **UI**, **Tabs**, **Accordion**, **Table**, **Tools**, **Text**, and **Composition** (`Child Fragment`).
- **Canvas** — drop, select, drag-reorder, nest into containers, and delete.
- **Validation bar** — live results from `validateSchema`.
- **Right panel** — tabbed: **Properties**, **JSON**, **Data**, with **Ask Weavo AI** (`PromptPanel.jsx`) pinned at the bottom on every tab.
- **Preview mode** — full-width live preview below the top bar with **Desktop (`100%`) / Tablet (`768px`) / Mobile (`390px`)** viewport switcher.

---

## Architecture

```mermaid
flowchart LR
  Palette[ComponentPalette] -->|drag| Canvas[BuilderCanvas]
  Canvas -->|select| Props[PropsPanel]
  Canvas -->|treeToSchema| Preview[PreviewPanel]
  Canvas -->|treeToSchema| JSON[JsonPanel]
  Canvas -->|validateSchema| Validation[ValidationPanel]
  Canvas -->|Save| API["POST schema API"]
  API --> Disk["app/schemas/*.schema.json"]
  API --> Manifest["app.weave.json"]
```

The Playground is a React tool, not a weave schema page. `SchemaRenderer` checks the hash and renders `<PlaygroundPage />` when the route is `#/playground`; otherwise it renders the active schema as usual.

---

## Module reference (`src/tools/playground/`)

| File | Responsibility |
| ---- | -------------- |
| `PlaygroundPage.jsx` | Top-level shell. Owns the `DndContext`, drag handlers, live `treeToSchema` + `validateSchema` memos, and the tabbed right panel. Wraps everything in `BuilderProvider`. |
| `BuilderProvider.jsx` | Reducer-backed state: `nodes` (tree) + `selectedId`, with actions `addNode`, `moveNode`, `deleteNode`, `updateProps`, `updateText`, `select`, `load`, `clear`. Exposes `useBuilder()`. |
| `schema-tree.js` | The component `CATALOG`, `createNode`, immutable tree ops, and `treeToSchema` / `schemaToTree` conversions. |
| `ComponentPalette.jsx` | Renders the catalog as `@dnd-kit` draggables grouped by category. |
| `BuilderCanvas.jsx` | Recursive canvas. Each node is sortable; each container is a droppable zone (supports nesting). Handles select / delete / drag handle. |
| `PropsPanel.jsx` | Data-driven property editor generated from each catalog entry's `fields`, plus a text-content editor for text-capable nodes. |
| `PreviewPanel.jsx` | Live preview via `renderNode`, wrapped in an error boundary so invalid in-progress schemas never crash the page. |
| `JsonPanel.jsx` | Shows the generated JSON; edits can be applied back to the canvas via `load()`. |
| `PlaygroundToolbar.jsx` | Load existing schema, set `schema-id` + title, Clear, and Save (validates before posting). |
| `index.js` | Barrel exports (`PlaygroundPage`, `BuilderProvider`, `useBuilder`). |

Styling lives in `src/scss-core/playground.scss` (imported by `app.scss`) and uses existing design tokens.

---

## Node & schema model

### Internal builder node

```js
{
  id: "n_ab12cd34",     // builder-internal, stripped on export
  type: "Button",        // component or HTML tag
  props: { label: "Click", variant: "primary" },
  text: "Badge",         // optional string content (text-capable nodes)
  children: []           // present on container nodes
}
```

### Exported schema

The builder's top-level node list is wrapped into the conventional `Page > Main` structure:

```json
{
  "type": "Page",
  "children": [
    {
      "type": "Main",
      "children": [
        { "type": "Section", "props": { "direction": "column" }, "children": [
          { "type": "Button", "props": { "label": "Click", "variant": "primary" } }
        ]}
      ]
    }
  ]
}
```

`schemaToTree()` reverses this: it unwraps `Page > Main`, assigns fresh ids, and turns string children into a node's `text`, so saved schemas round-trip back into the editor.

---

## Component catalog

Defined in `schema-tree.js` as `CATALOG`. Each entry drives both the palette and the Properties panel.

| Group | Components |
| ----- | ---------- |
| **Layout** | `Section`, `Container`, `Header`, `Footer`, `Card` (all containers) |
| **UI** | `Button`, `Input`, `Badge`, `Spinner`, `ProgressBar` |
| **Text** | `h1`, `h2`, `p` |

Each catalog entry:

```js
{
  type: "Button",
  label: "Button",
  group: "UI",
  defaultProps: { label: "Button", variant: "primary" },
  // isContainer: true,   // renders a nested drop zone
  // allowText: true,     // shows a "Text content" editor
  // defaultText: "...",
  fields: [
    { key: "label", label: "Label", type: "text" },
    { key: "variant", label: "Variant", type: "select",
      options: ["primary", "secondary", "default", "success", "danger"] },
    { key: "size", label: "Size", type: "select", options: ["", "sm", "lg"] }
  ]
}
```

`fields[].type` supports `text`, `number`, and `select` (with `options`). Empty-string prop values are dropped on update to keep the exported schema clean.

### Adding a new component to the palette

1. Ensure the component is registered in `ComponentMap` (`src/components/index.jsx`) and known to `validate-schema.js`.
2. Append an entry to `CATALOG` in `schema-tree.js` with `type`, `label`, `group`, optional `defaultProps` / `isContainer` / `allowText`, and `fields`.

No other changes are needed — the palette, props panel, preview, and validator pick it up automatically.

---

## Drag-and-drop behavior

Built on `@dnd-kit/core` + `@dnd-kit/sortable` + `@dnd-kit/utilities`.

- **Palette items** are draggables carrying `{ source: "palette", nodeType }`.
- **Canvas nodes** are sortable, carrying `{ source: "node", nodeId, nodeType, parentId, index }`.
- **Containers** (root + each container node) are droppable zones carrying `{ source: "container", containerId }`.

On drop (`PlaygroundPage.handleDragEnd`):

- From **palette** → `addNode(nodeType, containerId, index)`.
- From **canvas** → `moveNode(nodeId, containerId, index)`, with guards preventing a node from being dropped onto itself or into its own subtree.

The drop target resolves to the hovered container (append) or the hovered node's parent + index (insert before).

---

## Validation & preview

- **Validation** runs live via `validateSchema` (re-exported from the renderer) and is shown in the bar under the canvas as `errors[]` / `warnings[]`, or a green "Schema is valid".
- **Preview** uses the real `renderNode` inside an error boundary. Empty canvases show a placeholder; render-time errors show an inline message instead of crashing.
- **JSON** can be hand-edited and applied back to the canvas; invalid JSON shows an inline error and does not affect the tree.

---

## Save / Load (server-backed)

### Save

The toolbar **Save** validates the schema, then calls:

```
POST /api/weavo.weave/:weaveId/schema
Content-Type: application/json

{ "schemaId": "my-page", "title": "My Page", "schema": { ...Page schema... } }
```

Server (`src/server.js` → `src/server/weave-store.js::saveSchema`):

1. Validates `schemaId` (lowercase letters, numbers, dashes) and basic schema shape.
2. Writes `src/app/schemas/{schemaId}.schema.json`.
3. Adds/updates `schemas[schemaId] = { title, file }` in `app.weave.json`.
4. Invalidates the in-memory weave cache.
5. Returns `{ schemaId, title, file }`.

Client helper: `saveSchema(weaveId, { schemaId, title, schema })` in `src/runtime/fetchWeave.js`.

> The Express server (`npm run serve`) must be running. After a save, the playground reloads the active weave so the new schema shows up in **Load schema…** without a full page reload. Open `#/{weaveId}/{schemaId}` to view it as a page.

### Load

The toolbar's **Load schema…** dropdown lists every schema in the current weave (including ones you've saved). Selecting one calls `load(schema)`, which converts it back into editable canvas nodes via `schemaToTree()`.

---

## Files touched outside `src/tools/playground/`

| File | Change |
| ---- | ------ |
| `src/runtime/hash-routing.js` | `isPlaygroundRoute()` + `PLAYGROUND_ROUTE` |
| `src/runtime/SchemaRenderer.jsx` | Renders `<PlaygroundPage />` on the playground route (hash listener) |
| `src/runtime/fetchWeave.js` | `saveSchema()` client function |
| `src/runtime/index.js` | Re-exports `saveSchema`, `isPlaygroundRoute`, `PLAYGROUND_ROUTE` |
| `src/server/weave-store.js` | `saveSchema()` + cache invalidation |
| `src/server.js` | `POST /api/weavo.weave/:weaveId/schema` endpoint |
| `src/app/schemas/landing.schema.json` | Sample page schema (not routed by default) |
| `src/scss-core/app.scss` | Imports `playground.scss` |
| `package.json` | Adds `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` |

---

## Keyboard & interaction notes

- Click a node to select it (auto-switches the right panel to **Properties**).
- Click empty canvas to deselect.
- Drag handle (`⠿`) on each node initiates drag; the `×` button deletes it.
- A 4px pointer activation distance prevents accidental drags when clicking.

---

## Table component

Drag **Table** from the palette (under **Table**). You get a ready-made structure:

- **Table.Header** — column titles (hidden from palette; created by preset)
- **Table.Row** — body cells (drag **Table · Row** to add more rows)
- **Table.Footer** — footer cells (preset)

### Columns property

Select the **Table** node and set **Columns** in Properties. Header, every row, and footer automatically gain or lose **Table.Cell** children to match.

### Editing cell content

Select any cell on the canvas and edit **Text content** in Properties. Header cells drive the **Mobile label** on body/footer cells when column count changes.

---

## Known limitations / next steps

- **Live weave refresh after save** — `reloadWeave()` refetches the resolved weave into the playground.
- **Child schemas** — check **Child schema**, optionally pick **Attach to** a page. Save writes `isChild` / `parent` and inserts a `SchemaRef` on that page (ahead of `shared-footer` when present).
- **Undo / redo** — toolbar buttons, Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, and Ctrl/Cmd+Y. Selection changes are not history entries. Node duplication is still missing.
- **Import / export** — **Export** downloads `{schema-id}.schema.json`. **Import** reads a `.json` file, validates it, and loads it onto the canvas. A slug filename fills the schema id.
- **Reorder within a container** adjusts the insert index when a node moves downward in the same list. A drop that lands on the same slot is a no-op.
- Auth is not enforced on Save (dev-friendly); gate behind `isLoggedIn` from `WeaveProvider` if needed.
