# WeavoAI

WeavoAI turns plain-English prompts (like `"create a login form"`) into valid Weavo JSON schemas that load directly into the Playground.

It uses:

1. A **framework-aligned prompt generator** that automatically appends Weavo's component catalog, allowed props, layout rules, and listener names to every request.
2. A **hosted OpenAI-compatible LLM client** (starting with Google Gemini API's free tier via `.env`, easily switchable to Groq, OpenRouter, or OpenAI).
3. A **deterministic cache + validator** so repeating the same prompt returns the exact same schema and invalid JSON never reaches the canvas.

---

## Architecture

```
User prompt ("create a login form")
  -> Prompt Generator (appends Weavo rules from catalog + listeners)
  -> Prompt Cache (in-memory, SHA-256 of prompt + mode + [canvas, refine only] + catalog hash + model + endpoint)
       |-- Hit  -> Return cached draft immediately (repeatable until server restart)
       |-- Miss -> Hosted LLM (Gemini / OpenAI-compatible, temp=0, JSON mode)
                     -> Validate schema (1 self-repair retry on error)
                     -> Store draft in memory (NOT saved to repo)
  -> Load into Playground as an UNSAVED draft (warn user; Save commits to src/app/schemas/)
```

---

## Trade-offs & Free-Tier Notes

- **Framework rules are sent on every request**: Models do not remember previous requests, so the prompt generator attaches Weavo's rules automatically each time. Keep the rules compact so they fit comfortably within free-tier tokens-per-minute (TPM) limits.
- **Google Gemini API (Free Tier)**:
  - No credit card required; key from [Google AI Studio](https://aistudio.google.com/apikey).
  - OpenAI-compatible endpoint: `https://generativelanguage.googleapis.com/v1beta/openai/`
  - Limits (RPM / TPM / RPD) are per-project and visible in AI Studio.
  - Free-tier content may be used by Google to improve products — do not send private or client data.
- **Repeatability**: `temperature: 0` reduces variance, but Gemini does not guarantee identical output and rejects `seed` on this endpoint. The in-memory draft cache returns the same draft for repeated prompts until the server restarts or the rules, catalog, or model change.
- **Drafts are not saved**: Generated results stay in memory until you press Save, which writes to `src/app/schemas/`.

---

## Storage & Sync (decided)

- **Source of truth**: `src/app/schemas/*.schema.json`, committed to git.
- **Timestamps live inside each schema JSON**: `created` and `modified` (ISO strings) set by the save API. File modified dates are not used, because git resets them on clone and pull.
- **Postgres is a runtime copy**. A sync upserts a schema when its `modified` differs from the stored copy. Store the file's timestamp in a new column (e.g. `file_modified_at`). Keep `modified_on` as the database audit time.
- **Conflicts** (file and DB both changed): the newest `modified` wins.
- **File missing, DB row present**: delete the DB row. The file is the truth.
- **Deployment**: `WEAVO_STORE=dual` on the server. Save writes the file and the DB. The deploy ships files through git, and the sync runs afterward.
- **Production edits**: a Save on a deployed server writes to that server's disk. Export and commit those changes, or they live only in the DB and on that disk.

---

## Staged Implementation Plan

### Stage 0 — Provider Setup & API Smoke Test

Goal: Confirm the free API works and measure real limits before writing feature code.

- [x] Create a Gemini API key in Google AI Studio.
- [x] Add `LLM_API_URL`, `LLM_API_KEY`, and `LLM_MODEL` to `.env` (gitignored) and document placeholders in `.env.example`.
- [x] Run a single smoke-test request against the endpoint and check project rate limits in AI Studio.

### Stage 1 — Framework-Aligned Prompt Generator

Goal: Automatically build a compact, always-up-to-date system prompt from Weavo's codebase.

- [x] Create `src/server/ai/weavo-rules.md` and `src/server/ai/prompt-builder.js`:
  - Reads component types, allowed props/options, and container rules from `src/tools/playground/schema-tree.js`.
  - Reads valid listener names from `src/core/events/listeners.js`.
  - Exports `buildSystemPrompt()`, `buildUserPrompt(prompt, currentSchema, mode)`, and `getCatalogVersionHash()`.
- [x] Verify token size of the generated system prompt so it stays well under free-tier TPM limits.

### Stage 2 — LLM Client, Validation & Deterministic Cache

Goal: Reliable, repeatable JSON schema generation.

- [x] Create `src/server/ai/prompt-cache.js`:
  - **In-memory** cache (a `Map` in the server process). Drafts are not written to disk or the repo; the cache is cleared on server restart.
  - Key: `sha256(normalizedPrompt + mode + catalogHash + LLM_MODEL + LLM_API_URL + (mode === "refine" ? canvasJson : ""))`. Canvas is included only in refine mode, because the model never sees it in generate mode.
  - Normalize the prompt (trim, collapse whitespace, lowercase) so trivial differences hit the cache.
  - Exports `getCachedDraft(key)` and `setCachedDraft(key, schema)`. Only validated schemas are stored.
- [x] Create `src/server/ai/llm-client.js`:
  - `fetch`-based OpenAI-compatible client calling `${LLM_API_URL}/chat/completions`.
  - Uses `temperature: 0` and JSON response mode. **No** `seed`: Gemini's OpenAI-compatible endpoint rejects it with HTTP 400.
  - Parses and validates output against Weavo's schema rules; performs one self-repair retry if invalid.
  - Retries once on HTTP 429/503. Provider error bodies stay server-side.
  - Response is `{ schema, cached, attempts }` so the UI can tell fresh drafts from cached ones.
- [x] Make the validator usable on the server: `src/core/renderer/component-types.js` is a pure list of the 44 renderer types. `validate-schema.js` now checks against it instead of importing `ComponentMap` from the JSX index.
- [x] Include renderer components that have no palette entry (e.g. `Modal`, `List`, `Tooltip`, `Icon`) in the generated prompt.

### Stage 3 — Backend API Endpoint

Goal: Expose and verify the generation API end-to-end before touching the UI.

- [x] Add `POST /api/weavo.ai/generate` in `src/server.js`:
  - Request body: `{ prompt, currentSchema?, mode: "generate" | "refine", bypassCache?: boolean }`.
  - Response: `{ message, data: { schema, cached, attempts } }`. The `promptPreview` field was dropped, since it added nothing for the UI.
  - Errors: `{ code, message }`, with `errors` for `INVALID_SCHEMA`. Status codes: 400 for an empty prompt, invalid mode, or missing canvas; 503 when not configured; 502 for provider failures; 422 for invalid output.
  - Provider details stay in the server log.
- [x] Add `generateSchemaFromPrompt(...)` helper in `src/runtime/fetchWeave.js`. Not yet exercised in the browser (Stage 4).
- [x] Test via `curl`/HTTP: validation errors (400), generate (200), repeat (cached, 18 ms, identical), and refine (200, keeps the card and adds the link).

### Stage 3b — Props, Labels & Strict Checks (API hardening)

Goal: The model knows every prop each component accepts, and generated schemas are checked against them.

- [x] `src/core/renderer/component-props.js`: prop list for all 44 renderer components, taken from the component source. Pure JS, so the server can use it. Only confirmed enum values are listed.
- [x] `src/server/ai/strict-check.js`: rejects `UNKNOWN_PROP` (a prop the component does not accept, including event handlers placed in `props`) and `INPUT_NEEDS_LABEL` (an `Input` not inside a `Field` with a label, and no `aria-label`). Runs only after `validateSchema` passes, so the Playground's own validation is unchanged.
- [x] `prompt-builder.js` lists the full registry, not just the palette entries. Prompt is about 1,600 tokens.
- [x] `weavo-rules.md` corrected: `Input` does not render a `label` prop (its extra props go straight to the `<input>` element), so labels come from `Field`. The example now uses `Field`.
- [x] Tests: registry matches the 44 renderer types; strict checks pass and fail as expected; the rules example passes both validators; an unknown prop triggers one repair with the bad prop named.
- [x] Live run (cache bypassed): all five prompts (login, contact form, pricing, table, delete modal) valid on the first attempt, 1.2–3.4 s each.
- [ ] Still open: enum values (for example `size` and `speed`) are not checked, because the styles do not define them. Tooltip `position` is also unchecked.

### Stage 4 — Playground UI Integration

Goal: Connect the verified API to the Playground.

**Decided layout:** the prompt box sits at the bottom of the right-hand column and is visible on every tab (Preview, JSON, Properties, Data). If no AI key is configured, the box is replaced by the message "Weavo AI is not configured yet, contact your system manager."

- [x] Create `src/tools/playground/PromptPanel.jsx`:
  - Prompt input, **New page** vs. **Refine canvas** mode toggle (Refine is disabled on an empty canvas), starter chips (Login form, Pricing cards, Data table), loading/error states, and a **Regenerate** checkbox that skips the cache.
  - **Unsaved-draft warning**: after generating, show a banner: "Draft, not saved yet. It will be lost if you reload or the server restarts. Press Save to keep it." The banner clears once the draft is saved. A `beforeunload` guard runs while a draft is pending. Generating over a pending draft asks for confirmation.
  - **Save** uses the existing Playground save API (`POST /api/weavo.weave/:weaveId/schema`), which writes to `src/app/schemas/`. Only saved schemas enter the repo.
  - Runs `validateSchema(schema)` before calling `BuilderProvider.load(schema)`, so Undo/Redo works automatically.
- [x] `BuilderProvider.jsx` tracks `draftPending`. `PlaygroundToolbar.jsx` asks before replacing an unsaved draft (Load existing, Import, Clear), and clears the flag on load, clear, and successful save.
- [x] `PlaygroundPage.jsx` renders `<PromptPanel />` at the bottom of `.weavo-pg-right`. Styles added in `src/scss-core/playground.scss` (`.weavo-pg-ai*`, `.weavo-pg-status-warning`).
- [x] `npm run build` passes. Lint is clean. `GET /api/weavo.ai/status` returns `configured: true` on the running server.
- [x] Playground UI polish & browser check: decluttered top bar (**Editor | Preview** toggle, **File ▾** dropdown, **Save ▾** popover), full-width Preview with Desktop/Tablet/Mobile viewports, **Child Fragment (`SchemaRef`)** in palette + child-only dropdown in Properties, and verified `landing` renders all child schemas in Preview.

### Stage 5 — Verification & Documentation

Goal: Ensure everything builds cleanly and is easy to set up.

- [ ] Unit-test `prompt-builder.js` and `prompt-cache.js` with Node (verify identical prompts produce identical cache keys and cached responses).
- [ ] Drift check: fail the build if `COMPONENT_TYPES` in `src/core/renderer/component-types.js` differs from the `ComponentMap` keys in `src/components/index.jsx`. Stage 2 confirmed the current 44 match (checked by bundling the index with esbuild).
- [ ] Run `npm run build` and verify no errors.
- [x] Update `README.md`, `playground.md`, and landing page progress.

### Stage 6 (Future) — Smart Composition

Goal: Reuse existing child schemas at scale (e.g. dozens of footers/headers) without wasting tokens or letting the model invent IDs.

- **Server-first resolution (0 tokens, deterministic):** Node narrows child schemas down to the 1–3 matching IDs using explicit `@` picks, categories/tags, or defaults before calling the LLM.
- **LLM fills gaps only:** Gemini only receives the resolved IDs to place as `SchemaRef` nodes and generates new sections that do not exist yet. If every requested section already exists, the server can assemble `Page > Main` of `SchemaRef`s without calling Gemini.
