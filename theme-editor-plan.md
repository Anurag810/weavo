# Theme Editor Plan

## Goal

Build a dedicated `#/theme-editor` tool inside the Weavo framework repo that edits **shared theme documents**, previews them live with real components, and supports future multiple consumer apps/repos through **portable theme assets**.

## Positioning

Theme editing should stay separate from page-schema editing.

- themes are small, stable token documents
- schemas may grow large later
- theme editor should operate on a **theme document**, not page JSON
- child schema / JSON-shortening concerns are future scope only

## Dedicated route

Use a dedicated route like the playground:

- `#/playground` -> UI builder
- `#/theme-editor` -> theme builder

This keeps theme management independent from builder complexity.

## Core model

Themes should be framework-managed, portable assets:

```mermaid
flowchart LR
  themeDoc["theme.json"] --> themeEditor["#/theme-editor"]
  themeEditor --> applyTheme["applyTheme + registerTheme"]
  applyTheme --> preview["live component preview"]
  applyTheme --> framework["framework demo weaves"]
  applyTheme --> apps["future consumer app repos"]
```

## Theme form design

### Metadata

- `id`
- `name`
- `extends` (`light` or `dark`)

### Token editing modes

#### Basic mode

Curated high-impact tokens:

- Brand: `--color-primary`
- Surface: `--color-bg`, `--color-bg-elevated`, `--color-bg-muted`
- Text: `--color-text`, `--color-text-secondary`, `--color-text-muted`
- Border: `--border-light`, `--border-medium`
- Feedback: `--color-success`, `--color-warning`, `--color-danger`

#### Advanced mode

Expose **all** SCSS tokens through UI:

- all keys from `THEME_TOKEN_KEYS`
- searchable/filterable token list
- grouped by category
- raw token editing with validation
- optional reset-to-base per token

This keeps the editor approachable for most users while still giving full control.

## Live preview

Preview with real components from the framework:

- Button
- Card
- Input
- Badge
- Tabs
- Accordion
- Table

Changes should apply immediately using the current theme runtime.

## Runtime requirement

Custom themes must respect `extends`.

Current SCSS base themes only exist for `light` and `dark`, so custom themes should apply as:

1. set base `data-theme` to `extends`
2. layer token overrides through inline CSS variables

Example:

- `ocean` extends `light`
- base comes from light SCSS
- custom tokens override selected variables

## Save model

### First step

Use a shared local registry:

- register themes in `theme-registry.js`
- save custom themes in `localStorage`
- restore them on app boot

### Portable artifact

Themes should export/import as `.theme.json`:

```json
{
  "id": "ocean",
  "name": "Ocean",
  "extends": "light",
  "version": 1,
  "tokens": {
    "--color-primary": "#0284c7",
    "--color-bg": "#0f172a",
    "--color-text": "#f8fafc"
  }
}
```

This makes themes reusable across future consumer app repos.

## Relation to multiple repos

The theme editor lives in the framework repo, but the saved theme output should be reusable elsewhere:

- author theme in Weavo
- preview it in Weavo demo weaves
- export `.theme.json`
- import/use it in future generated or hand-built app repos

## Files likely involved

- `src/runtime/hash-routing.js`
- `src/runtime/SchemaRenderer.jsx`
- `src/core/themes/theme-registry.js`
- `src/core/themes/apply-theme.js`
- `src/core/themes/token-keys.js`
- `src/tools/theme-editor/ThemeEditorPage.jsx`
- optional `src/tools/theme-editor/ThemePreview.jsx`
- optional `src/scss-core/theme-editor.scss`
- `README.md`

## Suggested phases

1. `#/theme-editor` route + shell
2. Basic token form + live preview
3. Advanced full-token editor
4. Shared local theme registry restore/save
5. Export/import `.theme.json`
6. Backend theme registry APIs later
7. Weave-level theme references later

## Explicitly out of scope for this plan

- child weave / child schema
- JSON shortening / schema modularization
- backend publishing in first pass
- embedding theme editing into the playground right panel
- multi-repo scaffolding mechanics
