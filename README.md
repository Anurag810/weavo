# Weavo

**Dynamic SCSS + React + JSON Schema UI Framework**

[GitHub](https://github.com/Anurag810/weavo)
[License: GPL-3.0](LICENSE)

---

## Documentation

All project docs in one place:

| Document | What it covers |
| -------- | -------------- |
| [README.md](./README.md) | This page: setup, status, API, and milestones |
| [framework-architecture.md](./framework-architecture.md) | Framework vs consumer app split, weaves, schemas, and routing |
| [playground.md](./playground.md) | Drag-and-drop Playground: toolbar, palette, preview, child fragments, and save flow |
| [WeavoAI.md](./WeavoAI.md) | WeavoAI plan and stages: prompt-to-schema, Gemini setup, validation, and cache |
| [WeavoAI rules](./src/server/ai/weavo-rules.md) | Framework rules sent to the AI with every request (internal) |
| [theme-editor-plan.md](./theme-editor-plan.md) | Theme editor plan: editing shared theme documents with live preview and portable theme assets |

---

## Current Status

Weavo is an early-stage, schema-driven UI framework. This repo dogfoods a **WeavoApp** (`src/app/weavo.app.json`) with a `dev` weave. Pages use `#/{weaveId}/{schemaId}` (e.g. `#/dev/landing`). Large pages are composed from **child schemas** via `SchemaRef` (shared chrome like `shared-topbar` can be reused across pages).


| Milestone                    | Progress | Summary                                                                             |
| ---------------------------- | -------- | ----------------------------------------------------------------------------------- |
| **v0.1** — SCSS + components | ~98%     | CSS-variable theming, light/dark themes, 26 components, polished SCSS                    |
| **v0.2** — Schema renderer   | ~98%     | Renderer, Weaves, hash routing, validation, templates, listeners, **SchemaRef / child schemas** |
| **v0.3** — Backend API       | ~60%     | Express + weave/schema save API + Postgres store + WeavoAI API; theme CRUD planned      |
| **v0.4** — CLI               | ~25%     | `dev`, `build`, `setup-requirements` only                                             |
| **v0.5** — Docs + playground | ~70%     | Drag-and-drop playground, full-width responsive preview, WeavoAI, theme editor; docs site not started |
| **v1.0** — Builder MVP       | ~75%     | Palette, canvas, props/JSON/data panels, Child Fragment (`SchemaRef`), WeavoAI, save API |


## Recent Progress


| Area                       | Status  | Details                                                                                              |
| -------------------------- | ------- | ---------------------------------------------------------------------------------------------------- |
| **Theme system**           | Done    | `ThemeProvider`, light/dark + custom themes, `localStorage`, `setTheme` listener                     |
| **Theme editor**           | Done    | `#/theme-editor` — basic tokens, live preview, save/delete, export/import `.theme.json`              |
| **Weave system**           | Done    | `WeavoAppProvider`, `WeaveProvider`, `weavo.app.json`, `#/{weave}/{schema}` routing, `loadSchema` / `loadWeave` |
| **Playground**             | Done    | `#/playground` — drag-and-drop builder, Editor/Preview toggle (Desktop/Tablet/Mobile), Child Fragment (`SchemaRef`), File/Save menus, schema save API |
| **WeavoAI**                | Done    | Prompt-to-schema API (`POST /api/weavo.ai/generate`, `GET /api/weavo.ai/status`), strict prop/label checks, in-memory cache, pinned Playground prompt box (`WeavoAI.md`) |
| **Data binding**           | Partial | `{{ data.x }}` templates in renderer; Data Source panel in playground                                |
| **Schema registry**        | Done    | Weave manifests under `src/app/weaves/`; preview refs in `src/app/schema-registry.js`                   |
| **Event listeners**        | Done    | Root + props `listeners`; handlers: `loadSchema`, `loadWeave`, `setTheme`, `openModal`, etc.           |
| **Schema validation**      | Done    | `validate-schema.js` — structure, types, listeners; runs in `SchemaRenderer` and playground           |
| **Landing page**           | Done    | Thin parent + child sections (`landing-hero`, `landing-faq`, …); shared topbar/footer     |
| **Component library page** | Done    | Thin parent + section children; `fixture: true` for Theme Editor preview                  |
| **Child schemas**          | Done    | `SchemaRef` composition; `isChild` / optional `parent`; shared children (`shared-topbar`) |
| **AI assistant page**      | Done    | Thin parent + children (`search-hero`, `search-chat`, `search-notice`, …)     |
| **Dev console events**     | Planned | `weavo.on` / debug logging — deferred                                                     |


### Active routes


| Hash                 | Schema / tool            | Description                              |
| -------------------- | ------------------------ | ---------------------------------------- |
| `#/dev/landing`      | `landing.schema.json`    | Product landing page (default)           |
| `#/dev/components`   | `components.schema.json` | Component library showcase               |
| `#/dev/search`       | `search.schema.json`     | AI assistant interface (preview)         |
| `#/playground`       | *(framework tool)*       | Drag-and-drop schema builder             |
| `#/theme-editor`     | *(framework tool)*       | Custom theme editor + live preview       |

Legacy single-segment hashes (`#/landing`) redirect into the default weave (`#/dev/landing`).


---

## Vision

A full-stack, dynamic UI framework with the following goals:

- SCSS-based theming that uses **CSS variables and tokens**, not hardcoded values
- A **React component library** connected to the SCSS system
- **Serialize UI structure into JSON** for cross-platform rendering (web → mobile)
- **Render JSON schemas back into React**, with future export to iOS/Android
- A **drag-and-drop builder** for no-code/low-code UI creation
- **Backend support** via Express (Node.js) with optional FastAPI; schema/theme storage planned

---

## Installation

> These steps reflect the **current** early-stage setup. They will be updated as the CLI matures (`weavo create-app`, `weavo migrate`, npm publishing, etc.).

### Prerequisites

| Requirement | Notes |
| ----------- | ----- |
| **Node.js** | 18+ recommended (20+ tested with Vite 7) |
| **Package manager** | npm, pnpm, or yarn — the `weavo dev` CLI invokes `pnpm` internally |
| **Express backend** | Required at dev time — the frontend loads `weavo.app.json`, weaves, and schemas via `/api/*` |
| **Rust + wasm-pack** | Optional — only if you work on the `.wv` compiler (`weavo setup-requirements`) |

### 1. Clone and install (this repo)

```bash
git clone https://github.com/Anurag810/weavo.git
cd weavo
npm install   # or: pnpm install
```

### 2. Start development

Run **both** processes — Vite proxies `/api` to the Express server on port 3000.

**Terminal 1 — API server**

```bash
npm run serve   # http://localhost:3000
```

**Terminal 2 — Vite dev server**

```bash
npm run dev     # http://localhost:5173
```

Open [http://localhost:5173/#/dev/landing](http://localhost:5173/#/dev/landing) (default weave page).

Alternatively, start the frontend via the CLI (still requires `npm run serve` in another terminal):

```bash
npx weavo dev
```

### 3. Verify

```bash
curl http://localhost:3000/api/weavo.ping
# → {"message":"pong"}
```

| URL | What you should see |
| --- | ------------------- |
| `http://localhost:5173/#/dev/landing` | Landing page (default) |
| `http://localhost:5173/#/dev/components` | Component library |
| `http://localhost:5173/#/playground` | Drag-and-drop builder |
| `http://localhost:5173/#/theme-editor` | Theme editor |

Playground schema saves and weave loading require the API server to be running.

### 4. Production build

```bash
npm run build     # output → dist/
npm run preview   # optional — smoke-test the production bundle
```

The static `dist/` bundle still expects a running API (or `VITE_API_URL` pointing at one) for weave/schema data. A fully static deployment path is planned.

### 5. Optional — Rust / WASM toolchain

Only needed for `.wv` DSL compiler work — **not** required for the schema renderer, playground, or theme editor:

```bash
npx weavo setup-requirements
# or: npm run weavo setup-requirements
```

### Using Weavo in another app

Weavo is **not published to npm** yet (`package.json` is `"private": true`). Until `weavo create-app` and a consumer package ship, use one of these approaches:

#### Option A — Fork this repo (recommended today)

Treat `src/app/` as your product’s data layer and keep framework code in the same monorepo (how this repo dogfoods Weavo):

```
src/app/
├── weavo.app.json          # deployment config — lists weaves
├── weaves/*.weave.json     # weave manifests (schema registry per workspace)
└── schemas/*.schema.json   # page trees + child fragments (SchemaRef)
```

1. Fork or clone [weavo](https://github.com/Anurag810/weavo).
2. Replace manifests and schemas under `src/app/` with your app’s pages.
3. Set `defaultWeave` in `weavo.app.json` to your primary weave.
4. Run `npm run serve` + `npm run dev` as above.

See [framework-architecture.md](./framework-architecture.md) for the framework vs consumer-app split.

#### Option B — Embed framework code in an existing React app

Copy (or add as a git submodule) these folders into a Vite + React project:

| Folder | Purpose |
| ------ | ------- |
| `src/core/` | Renderer, themes, event listeners |
| `src/runtime/` | Boot, hash routing, `WeavoAppProvider`, `WeaveProvider` |
| `src/components/` | `ComponentMap` React library |
| `src/scss-core/` | CSS-variable tokens and component styles |
| `src/tools/` | Optional — playground (`#/playground`) and theme editor (`#/theme-editor`) |

Wire a root similar to `src/App.jsx`:

```jsx
import { WeavoAppProvider, WeaveProvider, SchemaRenderer } from "./runtime";
import { ThemeProvider } from "./core/themes";
import "./scss-core/app.scss";
```

Point Vite’s dev proxy at your Weavo API (`/api` → `http://localhost:3000`), or set `VITE_API_URL` to your backend base URL. Your app data still lives under an `app/` directory served by the Express weave store (or a future DB adapter).

> **Coming soon:** `weavo create-app`, installable npm package, and consumer-repo scaffolding. PostgreSQL persistence (`weavo migrate`, `weavo seed`) is available — see below.

### 6. Optional — PostgreSQL persistence (Phase 2)

By default Weavo reads/writes JSON under `src/app/`. To use PostgreSQL instead:

**Start Postgres**

```bash
cp .env.example .env
npm run db:up          # Docker — postgres:16 on localhost:5432
```

**Migrate and seed**

```bash
npm run db:migrate     # apply SQL migrations (audit columns + schema tables)
npm run db:seed        # upsert weavo.app.json + weaves + schemas into DB
```

**Enable the store**

In `.env`:

```bash
WEAVO_STORE=postgres   # read/write DB only
# or
WEAVO_STORE=dual       # read DB, write both DB + src/app/ (git source of truth)
```

Restart `npm run serve` after changing `WEAVO_STORE`.

| `WEAVO_STORE` | Reads from | Writes to |
| ------------- | ---------- | --------- |
| `file` (default) | `src/app/` | `src/app/` |
| `postgres` | PostgreSQL | PostgreSQL |
| `dual` | PostgreSQL | PostgreSQL + `src/app/` |

Deploy flow: `weavo migrate up` → `weavo seed` (first deploy or refresh) → `npm run serve`.

---

## CLI Commands

Weavo ships with a CLI at `bin/weavo.js`.

```bash
npx weavo <command>
```


| Command                    | Description                                         |
| -------------------------- | --------------------------------------------------- |
| `weavo setup-requirements` | Install Rust, wasm-pack, and build WebAssembly deps |
| `weavo dev`                | Start the Vite dev server (uses pnpm)               |
| `weavo build`              | Build the app for production                        |
| `weavo migrate up`         | Apply pending SQL migrations to PostgreSQL          |
| `weavo migrate status`     | List applied vs pending migrations                |
| `weavo seed`               | Upsert `src/app/` manifests and schemas into the DB |


### npm scripts


| Script                             | Description                             |
| ---------------------------------- | --------------------------------------- |
| `npm run dev`                      | Start Vite dev server                   |
| `npm run build`                    | Production build                        |
| `npm run preview`                  | Preview production build                |
| `npm run lint`                     | Run ESLint                              |
| `npm run serve`                    | Start Express backend (`src/server.js`) |
| `npm run test`                     | Run AI smoke test (`src/tests/`)        |
| `npm run weavo setup-requirements` | Same as `weavo setup-requirements`      |
| `npm run db:up`                    | Start PostgreSQL via Docker Compose     |
| `npm run db:migrate`               | Same as `weavo migrate up`              |
| `npm run db:seed`                  | Same as `weavo seed`                    |


---

## Project Structure

```
weavo/
├── bin/weavo.js              # CLI entry point
├── docker-compose.yml        # Local PostgreSQL (Phase 2)
├── .env.example              # DATABASE_URL, WEAVO_STORE
├── Cargo.toml                # Rust/WASM compiler config (source not yet implemented)
├── src/
│   ├── App.jsx               # Loads app weave + renders via SchemaRenderer
│   ├── main.jsx              # React bootstrap
│   ├── server.js             # Express backend (AI endpoints)
│   ├── server/
│   │   ├── store/            # file | postgres | dual store adapter
│   │   └── db/               # migrations, seed, pg client
│   ├── scss-core/            # CSS-variable tokens + component styles
│   │   ├── _variables.scss   # Shared + component tokens
│   │   ├── themes/           # _light.scss, _dark.scss color palettes
│   │   ├── app.scss          # SCSS entry
│   │   ├── layout.scss       # Layout + flex/grid utilities
│   │   ├── ui.scss           # UI component styles
│   │   └── landing.scss      # Landing page styles
│   ├── components/
│   │   ├── layouts/          # Page, Header, Footer, Sidebar, Main, Section, Navbar, Container
│   │   ├── ui/               # Button, Input, Card, Modal, Tabs, Table, Panel, etc.
│   │   ├── preview/          # SchemaPreview, PreviewBoundary (tool/runtime)
│   │   ├── withWeavoLayout.jsx
│   │   └── index.jsx         # ComponentMap registry
│   ├── core/                   # Framework engine
│   │   ├── renderer/           # JSON → React (renderNode, validate-schema)
│   │   ├── themes/             # ThemeProvider, apply-theme, registry
│   │   └── events/             # Schema listener registry + event binding
│   ├── runtime/                # Boot, routing, WeaveProvider, API clients
│   ├── tools/
│   │   ├── playground/         # Drag-and-drop builder (`#/playground`)
│   │   └── theme-editor/       # Custom theme editor (`#/theme-editor`)
│   ├── app/                    # Monorepo app data (this repo's WeavoApp)
│   │   ├── weavo.app.json      # App boot config
│   │   ├── schema-registry.js  # App-level preview schema refs
│   │   ├── weaves/             # Weave manifests (one per UI workspace)
│   │   └── schemas/            # Page schemas + .wv DSL sample
│   └── tests/                # Manual AI smoke test
├── public/                   # Static assets
├── package.json
├── vite.config.js
└── README.md
```

**Planned but not yet present:** `targets/`, `backend/` (separate package), docs site, Rust source files (`.wv` compiler), consumer-repo scaffolding (`weavo create-app`).

---

## Architecture

```
index.html → main.jsx → App.jsx → ThemeProvider → WeavoAppProvider → WeaveProvider → SchemaRenderer
                                                                                        ↓
                                                                                  ComponentMap → React DOM
                                                                                        ↑
                                                                                  app.scss (theming via data-theme)
```

The app loads a **WeavoApp** (lists weaves), an active **Weave** (group of schemas), and a **Theme** (light/dark). Themes apply via `data-theme` on `<html>`; choice persists in `localStorage` (`weavo.theme`).

---

## WeavoApp → Weave → Schema

| Term | Meaning |
| ---- | ------- |
| **Schema** | One JSON UI tree (a single screen) |
| **Weave** | A group of schemas — isolation boundary for one UI workspace |
| **WeavoApp** | Deployment boot config — lists weaves + `defaultWeave` |

For weave vs schema responsibilities, app isolation, and `#/{weaveId}/{schemaId}` routing, see **[framework-architecture.md](framework-architecture.md)**.

### WeavoApp (`src/app/weavo.app.json`)

```json
{
  "id": "weavo",
  "name": "Weavo Framework",
  "defaultWeave": "dev",
  "weaves": {
    "dev": {
      "title": "Development Workspace",
      "manifest": "weaves/dev.weave.json"
    }
  }
}
```

### Weave manifest (`src/app/weaves/dev.weave.json`)

```json
{
  "id": "dev",
  "name": "Development Workspace",
  "default": "landing",
  "schemas": {
    "landing": { "title": "Landing Page", "file": "schemas/landing.schema.json" },
    "shared-topbar": {
      "title": "Shared Topbar",
      "file": "schemas/shared-topbar.schema.json",
      "isChild": true
    },
    "landing-faq": {
      "title": "Landing FAQ",
      "file": "schemas/landing-faq.schema.json",
      "isChild": true,
      "parent": "landing"
    },
    "components": {
      "title": "Component Library",
      "file": "schemas/components.schema.json",
      "fixture": true
    },
    "search": { "title": "AI Assistant", "file": "schemas/search.schema.json" }
  }
}
```

| Flag | Meaning |
| ---- | ------- |
| `default` | Home page schema id (must **not** be a child) |
| `isChild: true` | Fragment only — not a hash route; inlined via `SchemaRef` |
| `parent` | Optional owning page id; **omit** for shared children reused by multiple pages |
| `fixture: true` | Theme Editor live-preview target (`#/theme-editor`), not Playground |

Register new schema files in the weave manifest (or save via Playground API).

### Child schemas (`SchemaRef`)

Composition, **not** navigation. URL stays on the parent page (e.g. `#/dev/landing`).

Parent shell example:

```json
{
  "type": "Page",
  "children": [
    {
      "type": "Main",
      "children": [
        { "type": "SchemaRef", "props": { "schema": "shared-topbar" } },
        { "type": "SchemaRef", "props": { "schema": "landing-hero" } },
        { "type": "SchemaRef", "props": { "schema": "shared-footer" } }
      ]
    }
  ]
}
```

Runtime notes:

- Resolved weave loads **all** schemas in one `GET .../resolved` call; `SchemaRef` is an in-memory lookup
- Renderer resolves `SchemaRef` in [`src/core/renderer/renderer.jsx`](src/core/renderer/renderer.jsx) with cycle + max-depth guards
- Hash / `setActiveSchema` refuse children (redirect to `parent` or weave default)
- Shared chrome today: `shared-topbar`, `shared-footer` (used by both `landing` and `components`)
- Playground supports dragging **Child Fragment (`SchemaRef`)** onto the canvas, picking a child schema from the Properties dropdown, saving as a child schema, and resolving children in live Preview

### Switching schemas

**Hash routing** — `#/{weaveId}/{schemaId}` e.g. `#/dev/landing`. Tools stay global: `#/playground`, `#/theme-editor`.

**Listener** — bind `loadSchema` on any button (schema id must exist in the active weave):

```json
{
  "type": "Button",
  "props": { "label": "Open Components", "variant": "primary" },
  "listeners": {
    "onClick": { "handler": "loadSchema", "schema": "components" }
  }
}
```

**Dynamic modal** — bind `openModal` (rendered via `WeaveProvider.showModal`, not by mutating JSON):

```json
{
  "type": "Button",
  "props": { "label": "Open dialog", "variant": "secondary" },
  "listeners": {
    "onClick": {
      "handler": "openModal",
      "header": "Title",
      "body": "Message body",
      "footer": [
        { "type": "Button", "props": { "label": "Close", "variant": "secondary" },
          "listeners": { "onClick": { "handler": "closeModal" } } }
      ]
    }
  }
}
```

---

## JSON Schema Format

```json
{
  "type": "Button",
  "props": {
    "label": "Submit",
    "variant": "primary",
    "className": "extra-class",
    "listeners": {
      "onClick": { "handler": "alert", "message": "Button clicked!" }
    }
  },
  "styles": {
    "padding": "16px",
    "color": "var(--color-primary)"
  },
  "children": "Click me"
}
```


| Field       | Description                                                                |
| ----------- | -------------------------------------------------------------------------- |
| `type`      | Component name from `ComponentMap`, HTML tag, or `SchemaRef`               |
| `props`     | Passed to the component; `listeners` inside props bind event handlers      |
| `listeners` | Optional at node root or inside `props` — binds event handlers             |
| `styles`    | Applied as inline `style` on the rendered element                          |
| `children`  | String, nested object, or array of nodes (recursive)                       |


### Schema validation

[`validate-schema.js`](src/core/renderer/validate-schema.js) checks schemas before render. Used by `SchemaRenderer` on load; intended for playground **Validate** and API **PUT** (not yet wired).

```javascript
import { validateSchema } from "./core/renderer/validate-schema.js";

const { valid, errors, warnings } = validateSchema(schema);
// errors: [{ path: "$.children[2].type", code: "UNKNOWN_TYPE", message: "..." }]
```

| Layer | What is checked |
| ----- | --------------- |
| Structure | Root/node shape; `props`, `styles`, `listeners` are plain objects |
| Types | `ComponentMap` keys, supported HTML tags, or `SchemaRef` |
| Listeners | Known events (`onClick`, `onChange`, …); handler registered in `listeners.js` |
| Children | String, single object, array, or omitted (matches renderer) |
| Warnings | Soft hints (e.g. root not `Page`) — do not block render |


### Application schemas

Located in `src/app/`:

| Path | Role |
| ---- | ---- |
| `weavo.app.json` | App boot config — lists weaves |
| `weaves/*.weave.json` | Weave manifest — schema registry per workspace |
| `schemas/*.schema.json` | Page parents, child fragments, and shared chrome |


| File / pattern | Purpose |
| -------------- | ------- |
| `weaves/dev.weave.json` | Active weave manifest (`default: landing`) |
| `schemas/landing.schema.json` | Landing **parent** (SchemaRefs only) |
| `schemas/landing-*.schema.json` | Landing section children (`parent: "landing"`) |
| `schemas/components.schema.json` | Components **parent** + Theme Editor `fixture` |
| `schemas/components-*.schema.json` | Components section children |
| `schemas/shared-topbar.schema.json` | Shared chrome child (no `parent`) |
| `schemas/shared-footer.schema.json` | Shared chrome child (no `parent`) |
| `schemas/search.schema.json` | AI assistant page (parent of `search-*` children) |
| `schemas/schema.wv` | Custom DSL sample for future Rust/WASM parser |


### Event listeners

Handlers registered in `src/core/events/listeners.js`: `alert`, `log`, `navigate`, `loadSchema`, `loadWeave`, `setTheme`, `openModal`, `closeModal`, `external`, `scrollTo`, `callAPI`, `setState`, `onClick`.

---

## Playground (Drag-and-Drop Builder)

Open the visual builder at [`#/playground`](http://localhost:5173/#/playground). The Playground lives in `src/tools/playground/` and reuses the same renderer and validator as the app.

| Area | What it does |
| ---- | ------------ |
| **Palette** (left) | Drag Layout, UI, Text, and Tools components onto the canvas |
| **Canvas** (center) | Drop, select, reorder, and nest components; delete per node |
| **Validation** (center, bottom) | Live results from `validateSchema` |
| **Right panel** | **Preview** (live `renderNode`), **JSON** (view/apply raw schema), **Properties**, **Data** (fetch URL + bind `{{ data.x }}`) |
| **Toolbar** | Load schema, set id + title, **Clear**, and **Save** to API |

**Save** posts to `POST /api/weavo.weave/:weaveId/schema`, which writes `src/app/schemas/{schema-id}.schema.json` and registers it in `src/app/weaves/{weave}.weave.json`. The Express server (`npm run serve`) must be running. After saving, reload and open `#/dev/{schema-id}` to view the new page.

See also [playground.md](playground.md) for palette catalog details.

## Theme Editor

Open at [`#/theme-editor`](http://localhost:5173/#/theme-editor). Edit custom themes (id, name, extends light/dark, key color tokens), preview live against the weave schema marked `fixture: true` (`components`, including its `SchemaRef` children via `weave.schemas`), and save to `localStorage` or export/import `.theme.json`.

| Feature | Status |
| ------- | ------ |
| Basic token form | Done |
| Live preview | Done |
| Save / delete custom themes | Done |
| Export / import `.theme.json` | Done |
| Advanced token editor (all keys) | Planned |
| Weave default theme in manifest | Planned |
| Backend theme API | Planned |

```mermaid
flowchart LR
  Palette -->|drag| Canvas
  Canvas -->|treeToSchema| Preview
  Canvas -->|treeToSchema| JSON
  Canvas -->|Save| API[POST schema API]
  API --> Disk["app/schemas/*.schema.json"]
  API --> Manifest["app/weaves/*.weave.json"]
```

---

## Theming System

Weavo uses a **hybrid theming architecture**: built-in light/dark themes ship as SCSS (`data-theme`), and a JSON theme format is reserved for future user-created themes.

### Token tiers


| Tier          | Purpose         | Example                             |
| ------------- | --------------- | ----------------------------------- |
| **Primitive** | Raw palette     | `--color-primary`, `--color-bg`     |
| **Semantic**  | UI meaning      | `--background`, `--text`            |
| **Component** | Widget-specific | `--btn-primary-bg`, `--card-shadow` |


Color tokens live in `[src/scss-core/themes/_light.scss](src/scss-core/themes/_light.scss)` and `[_dark.scss](src/scss-core/themes/_dark.scss)`. Component tokens in `[_variables.scss](src/scss-core/_variables.scss)` reference semantic vars — switching theme only overrides the color layer.

### Built-in themes (Phase 1 — implemented)


| ID      | Label | Mechanism                                 |
| ------- | ----- | ----------------------------------------- |
| `light` | Light | Default; `:root` / `[data-theme="light"]` |
| `dark`  | Dark  | `[data-theme="dark"]` overrides           |


Persistence: `localStorage` key `weavo.theme`.

### React API

```jsx
import { ThemeProvider, useTheme } from "./core/themes";

const { themeId, setTheme, themes, isDark } = useTheme();
setTheme("dark");
```

`ThemeProvider` wraps the app in `[App.jsx](src/App.jsx)`. `setTheme` is also passed into the schema renderer context for listeners.

### Schema-driven theme switch

```json
{
  "type": "Button",
  "props": { "label": "Dark mode", "variant": "secondary" },
  "listeners": {
    "onClick": { "handler": "setTheme", "theme": "dark" }
  }
}
```

Landing page topbar includes **Light** and **Dark** buttons using this pattern.

### JSON custom themes (Phase 2 — editor + local registry)

Custom themes use this format (validated against `[THEME_TOKEN_KEYS](src/core/themes/token-keys.js)`):

```json
{
  "id": "ocean",
  "name": "Ocean",
  "version": 1,
  "extends": "light",
  "tokens": {
    "--color-primary": "#0284c7",
    "--color-bg": "#0f172a",
    "--color-text": "#f8fafc"
  }
}
```

- `extends` — base SCSS theme (`light` | `dark`); custom tokens layer on top via CSS variables
- **Theme editor** at `#/theme-editor` — create, preview, save to `localStorage`, export/import `.theme.json`
- `registerTheme()` / `theme-registry.js` — custom themes restored on boot

### Future: theme platform (Phase 3)

Advanced token editor, weave-level default theme in `weavo.app.json`, backend `POST /theme`, theme gallery.

---

## Component Library

**26 components** — 8 layouts + 18 UI primitives. All styled via `scss-core/`. Compound subcomponents use dotted names in `ComponentMap` (e.g. `Card.Header`, `Table.Cell`).

### Layout Components (8/8)


| Component | Status | Notes                                  |
| --------- | ------ | -------------------------------------- |
| Page      | Done   | Grid layout wrapper                    |
| Header    | Done   | Flex, sticky                           |
| Footer    | Done   | Flex                                   |
| Sidebar   | Done   | Fixed min-width                        |
| Main      | Done   | Flex column, max-width 1200px          |
| Section   | Done   | Flex column                            |
| Navbar    | Done   | Custom; takes `items[]`, `activeIndex` |
| Container | Done   | In ComponentMap; flex wrapper          |


### UI Components (18/18)


| Component       | Status | Notes                                                 |
| --------------- | ------ | ----------------------------------------------------- |
| Button          | Done   | `variant`, `size`, `label`/`children`                 |
| Input           | Done   | Text input                                            |
| Card            | Done   | Compound: `.Header`, `.Body`, `.Footer`               |
| Badge           | Done   | `variant`; uses `children`                            |
| Modal           | Done   | Compound + Escape/overlay; dynamic via `openModal`      |
| Accordion       | Done   | Compound + toggle; `allowMultiple`, `defaultIndex`    |
| Tooltip         | Done   | Hover/focus                                           |
| Tabs            | Done   | Compound: `.TabList`, `.Tab`, `.TabPanel`             |
| Spinner         | Done   | Size/variant via className                            |
| ProgressBar     | Done   | `value`, `size`, `variant`, `speed`                   |
| List / ListItem | Done   | Styled `<ul>` / `<li>`                                |
| Icon            | Done   | Lucide wrapper by `name`                              |
| Radio / RadioGroup | Done | Single-choice inputs; `setTheme` in demo schemas      |
| Table           | Done   | Compound: `.Header`, `.Row`, `.Footer`, `.Cell`       |
| Panel           | Done   | Titled panel shell (tools + schema)                   |
| Field           | Done   | Labelled form field wrapper                           |
| ColorInput      | Done   | Color swatch + text input                             |


### Planned components

Dropdown, Avatar, Toast, Stepper.

---

## Backend API

Express server at `src/server.js` (port 3000).


| Route                                      | Status  | Description                          |
| ------------------------------------------ | ------- | ------------------------------------ |
| `GET /api/ping`                            | Done    | Health check → `"pong"`              |
| `GET /api/weavo.ai/status`                 | Done    | Reports whether `LLM_API_*` is configured |
| `POST /api/weavo.ai/generate`              | Done    | WeavoAI prompt-to-schema (`WeavoAI.md`) |
| `GET /api/weavo.weave/:weaveId`            | Done    | Weave manifest                       |
| `GET /api/weavo.weave/:weaveId/resolved`   | Done    | Full weave with schema trees         |
| `POST /api/weavo.weave/:weaveId/schema`    | Done    | Playground save schema               |
| `GET /api/weavo.weave/:weaveId/schema/:id` | Done    | Load single schema                   |
| `POST /theme`                              | Planned | Save theme                           |
| `GET /theme/:id`                           | Planned | Load theme                           |


---

## Milestone Breakdown

### v0.1 — Core Foundation (Theme Engine + UI Library)

**SCSS Theming (`scss-core/`)**

- [x] Setup SCSS project (variables, layout, ui, landing partials)
- [x] CSS variable system on `:root` (~230 tokens)
- [x] Utility classes (flex, grid, responsive breakpoints in `layout.scss`)
- [x] Default theme tokens with override support
- [x] Light/dark theme partials (`scss-core/themes/`)
- [x] ThemeProvider + runtime theme switching
- [x] `useTheme()` hook + `localStorage` persistence

**React Component Library (`components/`)**

- [x] Vite + React 19 + SCSS (JavaScript, not TypeScript)
- [x] 26 components with `variant`, `size`, compound subcomponents + Lucide Icons Wrapper
- [x] Linked to shared SCSS from `scss-core/`
- [x] Theme-aware via CSS variables (no per-component theme props required)

### v0.2 — JSON Schema & Renderer Engine

**Schema System (`core/renderer/`)**

- [x] JSON schema format (`type`, `props`, `styles`, `children`)
- [x] Recursive renderer engine
- [x] ComponentMap resolution + HTML tag fallback
- [x] Props and inline style mapping
- [x] Event listener binding (`alert`, `navigate`, `loadSchema`, `callAI`, etc.)
- [x] Multi-schema Weaves with hash routing (`#/dev/landing`, `#/dev/components`, `#/dev/search`)
- [x] Application schemas (landing, components, search) with professional content
- [x] `loadSchema` listener for programmatic navigation
- [x] Listeners at node root or inside `props`
- [x] `setTheme` listener for schema-driven theme switching
- [x] Schema validation (`validateSchema`, `validateNode` in `validate-schema.js`)
- [x] Dynamic modal via `openModal` / `closeModal` + `WeaveProvider.showModal`
- [x] Template bindings `{{ data.x }}` when context includes `data`
- [ ] Shared state / two-way `model: "chat.input"` binding

### v0.3 — Backend API for Theme & Schema Storage

- [x] Express chosen; basic init with CORS + JSON parsing
- [x] Weave + schema save/load API (playground)
- [ ] Theme CRUD routes
- [ ] Database integration (MongoDB or PostgreSQL)
- [ ] Schema validation on upload (reuse `validateSchema` on PUT)
- [ ] Auth (optional)

### v0.4 — CLI Tool

- [x] `weavo dev` — start dev server
- [x] `weavo build` — production build
- [x] `weavo setup-requirements` — Rust/WASM setup (needs Rust source)
- [ ] Scaffold new projects (`weavo create-app`)
- [ ] Generate components / themes
- [ ] Fetch schemas from remote API

### v0.5 — Docs + Live Playground

- [ ] Documentation site (Docusaurus or VitePress)
- [ ] SCSS token reference
- [ ] Component props documentation
- [ ] JSON schema spec
- [x] Live editor + preview (`#/playground` — JSON, props, data panels, validation)
- [x] Theme editor (`#/theme-editor` — basic tokens, export/import)

### v1.0 — UI Builder MVP

- [x] Drag-and-drop builder UI (`src/tools/playground/`)
- [x] Component palette sidebar
- [x] Canvas drop zone (nested containers)
- [x] Auto-generate JSON schema
- [x] Live preview panel
- [x] Save to API (writes `*.schema.json` + updates `weaves/*.weave.json`)
- [x] WeavoApp boot (`weavo.app.json` + `#/{weaveId}/{schemaId}`)
- [x] `loadWeave` listener for cross-weave navigation
- [x] Folder layout: `src/app/`, `src/core/`, `src/runtime/`, `src/tools/`
- [x] Child schemas (`SchemaRef`, `isChild`, optional `parent`, shared chrome)
- [x] Playground undo/redo (toolbar + Ctrl/Cmd+Z)
- [x] Export the current playground schema as `.schema.json`
- [x] Import a `.schema.json` file into the playground
- [x] Playground UX for creating/attaching child schemas (`Child Fragment` in palette, child-only dropdown, Save as Child schema, live Preview resolution)
- [x] WeavoAI prompt-to-schema box in Playground (`PromptPanel.jsx`)

### Miscellaneous

- [x] ESLint configured
- [x] GPL-3.0 license
- [x] README with progress tracking and Weave documentation
- [ ] Monorepo tooling
- [ ] Prettier + Husky hooks
- [ ] CI/CD (GitHub Actions)
- [ ] Contributing guide
- [ ] Frappe-style dev console (`weavo.debug.enable`, `weavo.on/off`) — planned

---

## Known Issues & Next Steps

1. **Theme editor v2** — advanced token editor, apply custom theme globally, weave default theme
2. **Rust compiler** — `Cargo.toml` exists but no `.rs` source files yet
3. **Tests** — only a manual AI smoke test
4. **Two-way binding** — `model: "chat.input"` not wired; templates are read-only
5. **Playground polish** — undo/redo, schema export, and schema import are in the toolbar
6. **Persistence (Phase 2)** — PostgreSQL + JSONB store adapter, `weavo migrate`, `weavo seed`, dual-write; theme DB storage not started

**Suggested next work:**

1. Commit Phase 2 persistence work; smoke-test file + postgres + dual modes

---

## Theming (quick reference)

All components consume **CSS custom properties** from `[src/scss-core/_variables.scss](src/scss-core/_variables.scss)` and theme partials. See [Theming System](#theming-system) above for architecture, API, and future JSON themes.

---

## License

[GPL-3.0](LICENSE)