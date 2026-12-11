import { createHash } from "crypto";

/**
 * In-memory draft cache for WeavoAI.
 *
 * Drafts are never written to disk or to the repo. The cache is cleared when the
 * server restarts. Keys include everything that changes the model's input, so a
 * hit always means "same request, same rules, same model".
 */

const MAX_ENTRIES = 200;
const store = new Map();

/** Trim, collapse whitespace, and lowercase, so trivial differences share a key. */
export function normalizePrompt(prompt) {
  return String(prompt ?? "").trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * Canvas is part of the key only in refine mode, because the model only sees it
 * then (see buildUserPrompt in prompt-builder.js).
 */
export function buildCacheKey({ prompt, mode, currentSchema, catalogHash, model, apiUrl }) {
  const isRefine = mode === "refine" && currentSchema != null;
  const canvas = isRefine ? JSON.stringify(currentSchema) : "";
  const material = JSON.stringify([
    normalizePrompt(prompt),
    isRefine ? "refine" : "generate",
    catalogHash,
    model,
    apiUrl,
    canvas,
  ]);
  return createHash("sha256").update(material).digest("hex");
}

/** Returns a deep copy, so callers can't mutate cached drafts. */
export function getCachedDraft(key) {
  if (!store.has(key)) return undefined;
  return structuredClone(store.get(key));
}

/** Store only schemas that passed validation. Oldest entries are evicted first. */
export function setCachedDraft(key, schema) {
  if (store.has(key)) store.delete(key);
  store.set(key, structuredClone(schema));
  while (store.size > MAX_ENTRIES) {
    store.delete(store.keys().next().value);
  }
}

export function clearDraftCache() {
  store.clear();
}

export function draftCacheSize() {
  return store.size;
}
