const API_BASE = import.meta.env.VITE_API_URL ?? "";

function apiUrl(path) {
  return `${API_BASE}${path}`;
}

/**
 * Fetch a fully resolved weave (manifest + all schema trees) from the API.
 * @param {string} weaveId
 * @returns {Promise<import('./types.js').ResolvedWeave>}
 */
export async function fetchWeave(weaveId) {
  const response = await fetch(apiUrl(`/api/weavo.weave/${encodeURIComponent(weaveId)}/resolved`));

  if (!response.ok) {
    throw new Error(`Failed to load weave "${weaveId}" (${response.status})`);
  }

  const body = await response.json();
  return body.data;
}

/**
 * Fetch weave manifest only (no schema trees).
 */
export async function fetchWeaveManifest(weaveId) {
  const response = await fetch(apiUrl(`/api/weavo.weave/${encodeURIComponent(weaveId)}`));

  if (!response.ok) {
    throw new Error(`Failed to load weave manifest "${weaveId}" (${response.status})`);
  }

  const body = await response.json();
  return body.data;
}

/**
 * Fetch a single schema tree from the API.
 */
export async function fetchSchema(weaveId, schemaId) {
  const response = await fetch(
    apiUrl(`/api/weavo.weave/${encodeURIComponent(weaveId)}/schema/${encodeURIComponent(schemaId)}`)
  );

  if (!response.ok) {
    throw new Error(`Failed to load schema "${schemaId}" (${response.status})`);
  }

  const body = await response.json();
  return body.data;
}

/**
 * Whether the server has WeavoAI configured (LLM settings present in .env).
 * @returns {Promise<{ configured: boolean }>}
 */
export async function fetchWeaveAIStatus() {
  const response = await fetch(apiUrl("/api/weavo.ai/status"));
  if (!response.ok) {
    throw new Error(`WeavoAI status failed (${response.status})`);
  }
  const body = await response.json();
  return body.data;
}

/**
 * Generate a draft Weavo schema from a prompt (WeavoAI).
 * The draft is not saved. Load it into the Playground and press Save to persist it.
 * @returns {Promise<{ schema: object, cached: boolean, attempts: number }>}
 * @throws {Error} with `code` (and `errors` for INVALID_SCHEMA) when generation fails
 */
export async function generateSchemaFromPrompt({
  prompt,
  currentSchema = null,
  mode = "generate",
  bypassCache = false,
}) {
  const response = await fetch(apiUrl("/api/weavo.ai/generate"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, currentSchema, mode, bypassCache }),
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(body.message || `WeavoAI request failed (${response.status})`);
    error.code = body.code;
    error.errors = body.errors;
    throw error;
  }

  return body.data;
}

/**
 * Save (create or overwrite) a schema in a weave. The server writes
 * `{schemaId}.schema.json` and registers it in the weave manifest.
 */
export async function saveSchema(weaveId, { schemaId, title, schema, isChild = false, parent = null }) {
  const response = await fetch(apiUrl(`/api/weavo.weave/${encodeURIComponent(weaveId)}/schema`), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ schemaId, title, schema, isChild, parent }),
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(body.message || `Failed to save schema "${schemaId}" (${response.status})`);
  }

  return body.data;
}
