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

- one schema directory: `src/builder/mock-schemas/`
- one weave manifest today: `app.weave.json`
- multiple schemas inside that weave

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
| **Loom** *(planned)* | Workspace / org | Top-level container for multiple weaves (multiple apps) |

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

## Multi-app routing vision

Today the demo assumes a single weave (`app`) and URLs look like `#/landing`. The target contract for multiple apps:

```
#/{weaveId}/{schemaId}
```

Examples:

- `#/app/landing` — demo app, landing page
- `#/shop/catalog` — another app’s catalog page
- `#/admin/dashboard` — same schema id name, different weave → no conflict

```mermaid
flowchart TB
  loom["Loom workspace"]
  loom --> weaveA["weave: app"]
  loom --> weaveB["weave: shop"]
  weaveA --> s1["schema: landing"]
  weaveA --> s2["schema: components"]
  weaveB --> s3["schema: catalog"]
  weaveB --> s4["schema: dashboard"]
```

**Within a weave:** `loadSchema: "products"` resolves to `#/{currentWeave}/products`.

**Across weaves (future):** explicit only, e.g. `loadWeave` with `{ weave: "shop", schema: "catalog" }` — not accidental bare `#/catalog`.

**Backward compatibility:** `#/landing` may redirect to `#/app/landing` while a single default weave is bootstrapped.

## Child schema and JSON shortening *(future)*

Separate from top-level routing. A page schema can **include** another schema by reference (`SchemaRef` / child schema) to shorten JSON — composition, not navigation. The URL stays `#/{weave}/{parentSchema}`; the child is merged at render time from the weave registry. See out-of-scope note below — design TBD.

## Near-term implications

1. Build theme editor inside Weavo.
2. Keep theme save/export portable.
3. Keep demo schemas in this repo only as examples/showcase.
4. Treat real apps as separate repos later.
5. Do not let future child schema / JSON-shortening concerns drive this repo split yet.
6. When implementing multi-weave routing, follow the `#/{weaveId}/{schemaId}` contract and weave allowlist rules in this doc.

## Future possibilities

- `weavo create-app` CLI command
- frontend/backend starter templates
- shared package or registry model for themes
- import/export workflow for schemas and themes
- multi-weave hash routing: `#/{weaveId}/{schemaId}` (see [framework-architecture.md](framework-architecture.md#multi-app-routing-vision))
- `loadWeave` listener for explicit cross-app navigation

## Out of scope for now

- multi-repo automation
- package publishing strategy
- child weave / child schema architecture
- JSON shortening / schema modularization strategy
