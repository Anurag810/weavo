import { createHash } from "crypto";
import { readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { COMPONENT_PROPS } from "../../core/renderer/component-props.js";
import listeners from "../../core/events/listeners.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RULES_PATH = path.join(__dirname, "weavo-rules.md");

/** One line per component with every prop it accepts. */
function serializeComponents() {
  return Object.entries(COMPONENT_PROPS)
    .map(([type, props]) => {
      const names = Object.entries(props).map(([name, type]) => `${name}: ${type}`);
      return names.length > 0 ? `- ${type} | props: ${names.join("; ")}` : `- ${type} | props: none (children only)`;
    })
    .join("\n");
}

function serializeListeners() {
  return Object.keys(listeners).sort().join(", ");
}

/**
 * Build the complete framework-aligned system prompt by combining
 * hand-written rules (`weavo-rules.md`) with the live component registry
 * and registered listener names.
 */
export function buildSystemPrompt() {
  const rules = readFileSync(RULES_PATH, "utf-8").trim();

  return [
    rules,
    "",
    "## Component Reference (auto-generated from Weavo's component source)",
    "Global attributes allowed on any component: id, className, style, role, title, tabIndex, aria-*, data-*.",
    serializeComponents(),
    "",
    "## Registered Event Listeners (auto-generated from Weavo)",
    serializeListeners(),
  ].join("\n");
}

/**
 * Build the user message for generate or refine mode.
 */
export function buildUserPrompt(prompt, currentSchema = null, mode = "generate") {
  const cleanPrompt = String(prompt || "").trim();
  if (mode === "refine" && currentSchema) {
    return [
      "Mode: refine existing Weavo schema.",
      "Keep existing structure unless the request asks to change it. Return the full updated JSON schema.",
      "",
      "Current schema:",
      JSON.stringify(currentSchema),
      "",
      `Request: ${cleanPrompt}`,
    ].join("\n");
  }

  return [
    "Mode: generate new Weavo page schema.",
    `Request: ${cleanPrompt}`,
  ].join("\n");
}

/**
 * Short hash of the system prompt (rules + component reference + listeners).
 * Used to automatically invalidate cached drafts when Weavo changes.
 */
export function getCatalogVersionHash() {
  return createHash("sha256").update(buildSystemPrompt()).digest("hex").slice(0, 12);
}
