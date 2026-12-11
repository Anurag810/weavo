# Weavo Framework Architecture

## Goal

Keep `weavo` focused as the **framework and tooling repo**, while allowing real products/apps to live in **separate repos** with their own frontend/backend boilerplates and app-specific control.

## Repo split

### This repo: `weavo`

This repository should contain:

- framework runtime
- schema renderer
- React component library
- SCSS token system
- theme system
- playground / builder
- theme editor
- demo weave manifests and demo schemas
- future CLI and scaffolding tools

### Future consumer app repos

Separate app repos should contain:

- app-specific frontend
- app-specific backend
- auth / database / deployment setup
- business logic
- app-owned schemas
- imported or referenced Weavo themes

## Why this split is good

- keeps framework concerns clean
- avoids turning this repo into one giant product repo
- gives app creators better control over architecture
- makes theme and schema artifacts portable
- makes future scaffolding (`weavo create-app`) much clearer

## Theme ownership

Themes should be authored in the framework repo and treated as **portable assets**.

- create/edit theme in Weavo
- export `.theme.json`
- import or reference it in other app repos

This means themes are not tightly coupled to one demo weave or one schema file.

## Current repo reality

Today the repo does **not** have an `apps/` folder. The current structure is:

- one app directory: `src/app/`
- app boot config: `src/app/weavo.app.json`
- weave manifests: `src/app/weaves/`
- page schemas: `src/app/schemas/`

So near-term “multiple app support” should be thought of as:

- framework repo stays generic
- future app repos are external
- current repo may later support multiple **weave manifests**, but that is not the same as multiple full apps

## Recommended future flow

```mermaid
flowchart TB
  framework["weavo framework repo"] --> components["components + renderer + tooling"]
  framework --> playground["playground"]
  framework --> themeEditor["theme editor"]
  themeEditor --> themeDoc["portable .theme.json"]
  framework --> cli["future CLI / scaffolding"]
  cli --> appRepoA["consumer app repo A"]
  cli --> appRepoB["consumer app repo B"]
  themeDoc --> appRepoA
  themeDoc --> appRepoB
```

## Weave vs schema

These are different layers — do not mix their responsibilities.

| Layer | What it is | Responsibility |
| ----- | ---------- | -------------- |
| **Schema** | One JSON UI tree (`*.schema.json`) | Page structure, components, **and routing intent** (links, `loadSchema`, `navigate`, listeners) |
| **Weave** | App manifest (`*.weave.json`) | Registry of schema ids → files, default page, **app isolation boundary** |
| **WeavoApp** | Deployment (`weavo.app.json`) | Lists weaves in this repo/deployment; picks `defaultWeave` |

**Schema declares where to go. Weave declares where you are allowed to go.**

Routing is schema-driven (navbar `href`, button listeners). The weave only registers valid schema ids for that app — it is not the router itself. Runtime (`WeaveProvider`, `listeners.js`, hash sync) executes what schemas declare, gated by the active weave allowlist.

## App isolation and routing

**Rule:** top-level navigation to a schema is only allowed when that schema id is registered in the **active weave**.

- `loadSchema` → must resolve to an id in `weave.schemas` (already enforced in `setActiveSchema`)
- Hash routes → should resolve to `#/{weaveId}/{schemaId}` and reject unknown ids
- Invalid or foreign schema ids → fallback to weave `default` or a 404 schema (TBD)

This gives **per-app isolation**: `shop` and `admin` can both have a `dashboard` schema without collision, because each id lives inside its own weave namespace.

### Reserved tool routes (not in weave)

Framework tools stay global and are **not** weave schemas:

- `#/playground`
- `#/theme-editor`

## Multi-app routing

**Contract:** `#/{weaveId}/{schemaId}`

Examples (this repo):

- `#/dev/landing` — development weave, landing page
- `#/dev/components` — component showcase
- `#/playground` / `#/theme-editor` — framework tools (not weave schemas)

```mermaid
flowchart TB
  weavoApp["WeavoApp: weavo"]
  weavoApp --> weaveDev["weave: dev"]
  weaveDev --> s1["schema: landing"]
  weaveDev --> s2["schema: components"]
  weaveDev --> s3["schema: search"]
```

**Within a weave:** `loadSchema: "components"` resolves to `#/{currentWeave}/components`.

**Across weaves:** explicit only via `loadWeave` with `{ weave: "other", schema: "page" }`.

**Backward compatibility:** `#/landing` redirects to `#/{defaultWeave}/landing`.

## Child schema and JSON shortening

A page schema can **include** another schema by reference (`SchemaRef`) — composition, not navigation. The URL stays `#/{weave}/{parentSchema}`; the child is inlined at render time from the weave registry.

**Implemented** in this repo:

- Renderer: [`src/core/renderer/renderer.jsx`](src/core/renderer/renderer.jsx) (`SchemaRef` + cycle/depth guards)
- Routing guards: children are not page routes (`isChild`); optional `parent` for page-specific fragments
- Demo: `landing` / `components` parents; shared `shared-topbar` / `shared-footer`; section children under each page
- Eager load: `GET /api/weavo.weave/:id/resolved` returns all schemas so refs need no extra round-trips

Weave manifest flags:

- `isChild: true` — not a top-level route
- `parent: "landing"` — optional; page-specific child. **Omit `parent` for shared children** (e.g. `shared-topbar`) reused by multiple pages via `SchemaRef`
- `fixture: true` — Theme Editor preview target (not Playground)

Example node: `{ "type": "SchemaRef", "props": { "schema": "shared-topbar" } }`

Attachment is declared by **who references** the child (`SchemaRef`), not by requiring a single parent.

## Near-term implications

1. Theme editor + portable `.theme.json` export (done for basic tokens).
2. Keep demo schemas in this repo as dogfood / showcase.
3. Treat real product apps as separate repos later (same WeavoApp shape).
4. Prefer child schemas before persisting large JSONB blobs (Phase 2).
5. Multi-weave routing uses `#/{weaveId}/{schemaId}` and weave allowlists.

## Future possibilities

- `weavo create-app` CLI command
- frontend/backend starter templates
- shared package or registry model for themes
- import/export workflow for schemas and themes
- Playground UX to extract/attach child schemas
- Postgres persistence + `weavo migrate` (Phase 2)
- Lazy load page + its children instead of full weave resolve

## Out of scope for now

- multi-repo automation
- package publishing strategy
- org / multi-tenant auth
- child **weaves** (weaves stay top-level apps; only schemas are children)
