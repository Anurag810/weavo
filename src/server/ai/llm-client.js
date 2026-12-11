import { validateSchema } from "../../core/renderer/validate-schema.js";
import { buildSystemPrompt, buildUserPrompt, getCatalogVersionHash } from "./prompt-builder.js";
import { buildCacheKey, getCachedDraft, setCachedDraft } from "./prompt-cache.js";
import { checkStrictSchema } from "./strict-check.js";

const REQUEST_TIMEOUT_MS = 60_000;
const TRANSIENT_RETRY_DELAY_MS = 2_000;
const TRANSIENT_STATUSES = new Set([429, 503]);
const MAX_OUTPUT_TOKENS = 8192;
const MAX_GENERATION_ATTEMPTS = 2; // first call + one self-repair
const MAX_REPAIR_ERRORS = 10;

export class WeavoAIError extends Error {
  constructor(code, message, details) {
    super(message);
    this.name = "WeavoAIError";
    this.code = code;
    this.details = details;
  }
}

/** True when all three LLM settings are present. Never returns the key itself. */
export function isLLMConfigured() {
  return Boolean(
    (process.env.LLM_API_URL ?? "").trim() &&
      (process.env.LLM_API_KEY ?? "").trim() &&
      (process.env.LLM_MODEL ?? "").trim()
  );
}

/** Reads LLM settings from the environment (loaded from .env by the server). */
export function readLLMConfig() {
  const apiUrl = (process.env.LLM_API_URL ?? "").trim().replace(/\/+$/, "");
  const apiKey = (process.env.LLM_API_KEY ?? "").trim();
  const model = (process.env.LLM_MODEL ?? "").trim();

  if (!apiUrl || !apiKey || !model) {
    throw new WeavoAIError(
      "NOT_CONFIGURED",
      "WeavoAI is not configured. Set LLM_API_URL, LLM_API_KEY, and LLM_MODEL in .env."
    );
  }
  return { apiUrl, apiKey, model };
}

/** One OpenAI-compatible chat completion. Retries once on 429/503 (busy or rate limited). */
export async function requestCompletion(messages, config = readLLMConfig()) {
  // No `seed`: Gemini's OpenAI-compatible endpoint rejects it (HTTP 400).
  // Repeatability comes from temperature 0 plus the draft cache.
  const body = JSON.stringify({
    model: config.model,
    messages,
    temperature: 0,
    response_format: { type: "json_object" },
    max_tokens: MAX_OUTPUT_TOKENS,
  });

  for (let attempt = 1; ; attempt += 1) {
    const res = await fetch(`${config.apiUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (res.ok) {
      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content;
      if (typeof content !== "string" || !content.trim()) {
        throw new WeavoAIError("EMPTY_RESPONSE", "The model returned an empty response.");
      }
      return content;
    }

    if (TRANSIENT_STATUSES.has(res.status) && attempt === 1) {
      await new Promise((resolve) => setTimeout(resolve, TRANSIENT_RETRY_DELAY_MS));
      continue;
    }

    // Keep the provider's error body server-side only.
    const providerBody = await res.text().catch(() => "");
    const message =
      res.status === 401 || res.status === 403
        ? "The model provider rejected the API key. Check LLM_API_KEY in .env."
        : res.status === 400
          ? "The model provider rejected the request. Check LLM_MODEL and server logs."
          : res.status === 429
            ? "The model provider's rate limit was reached. Try again in a minute."
            : "The model provider is unavailable right now. Try again shortly.";
    throw new WeavoAIError("PROVIDER_ERROR", message, {
      status: res.status,
      body: providerBody.slice(0, 500),
    });
  }
}

/** Parses model output. Tolerates a stray markdown fence even though JSON mode is on. */
export function parseSchemaJson(content) {
  const cleaned = content
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  return JSON.parse(cleaned);
}

function repairMessage(errors) {
  const lines = errors
    .slice(0, MAX_REPAIR_ERRORS)
    .map((e) => `- ${e.path}: ${e.message}`)
    .join("\n");
  return [
    "Your previous response is not a valid Weavo schema:",
    lines,
    "Return the corrected full schema as raw JSON only. Use only the listed component types, props, and listener names.",
  ].join("\n");
}

/**
 * Generate a validated Weavo schema from a prompt.
 *
 * @returns {Promise<{ schema: object, cached: boolean, attempts: number }>}
 * @throws {WeavoAIError} with code NOT_CONFIGURED, PROVIDER_ERROR, EMPTY_RESPONSE, or INVALID_SCHEMA
 */
export async function generateSchema({
  prompt,
  currentSchema = null,
  mode = "generate",
  bypassCache = false,
} = {}) {
  const cleanPrompt = String(prompt ?? "").trim();
  if (!cleanPrompt) {
    throw new WeavoAIError("EMPTY_PROMPT", "Describe the screen you want to generate.");
  }

  const config = readLLMConfig();
  const key = buildCacheKey({
    prompt: cleanPrompt,
    mode,
    currentSchema,
    catalogHash: getCatalogVersionHash(),
    model: config.model,
    apiUrl: config.apiUrl,
  });

  if (!bypassCache) {
    const cached = getCachedDraft(key);
    if (cached) {
      return { schema: cached, cached: true, attempts: 0 };
    }
  }

  const messages = [
    { role: "system", content: buildSystemPrompt() },
    { role: "user", content: buildUserPrompt(cleanPrompt, currentSchema, mode) },
  ];

  let errors = [];
  for (let attempt = 1; attempt <= MAX_GENERATION_ATTEMPTS; attempt += 1) {
    const content = await requestCompletion(messages, config);

    let schema = null;
    try {
      schema = parseSchemaJson(content);
    } catch {
      errors = [{ path: "$", code: "INVALID_JSON", message: "Response is not valid JSON." }];
    }

    if (schema !== null) {
      const result = validateSchema(schema);
      // Strict checks (known props, labeled inputs) run only once the base schema is valid.
      const problems = result.valid ? checkStrictSchema(schema) : result.errors;
      if (problems.length === 0) {
        setCachedDraft(key, schema);
        return { schema, cached: false, attempts: attempt };
      }
      errors = problems;
    }

    // Show the model its own output and the exact errors, then ask for a fix.
    messages.push({ role: "assistant", content });
    messages.push({ role: "user", content: repairMessage(errors) });
  }

  throw new WeavoAIError(
    "INVALID_SCHEMA",
    "The model did not return a valid Weavo schema. Try rephrasing the request.",
    { errors: errors.slice(0, MAX_REPAIR_ERRORS) }
  );
}
