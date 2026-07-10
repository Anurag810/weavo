/** Reserved virtual route for the drag-and-drop builder. */
export const PLAYGROUND_ROUTE = "playground";

/** Reserved virtual route for the theme editor. */
export const THEME_EDITOR_ROUTE = "theme-editor";

const TOOL_ROUTES = new Set([PLAYGROUND_ROUTE, THEME_EDITOR_ROUTE]);

/**
 * @typedef {object} WeavoAppManifest
 * @property {string} id
 * @property {string} [name]
 * @property {string} defaultWeave
 * @property {Record<string, { title?: string, manifest: string }>} weaves
 */

/**
 * @typedef {{ type: 'tool', tool: string }} ToolRoute
 * @typedef {{ type: 'weave', weaveId: string, schemaId: string | null, legacy?: boolean }} WeaveRoute
 */

/**
 * Parse hash into a tool route or weave route.
 * @param {string} [hash]
 * @param {WeavoAppManifest | null} [weavoApp]
 * @returns {ToolRoute | WeaveRoute}
 */
export function parseHashRoute(hash = window.location.hash, weavoApp = null) {
  const match = hash.match(/^#\/([^/?#]+)(?:\/([^/?#]+))?/);

  if (!match) {
    return {
      type: "weave",
      weaveId: weavoApp?.defaultWeave ?? "weavo",
      schemaId: null,
    };
  }

  const [, seg1, seg2] = match;

  if (!seg2 && TOOL_ROUTES.has(seg1)) {
    return { type: "tool", tool: seg1 };
  }

  if (seg2) {
    return { type: "weave", weaveId: seg1, schemaId: seg2 };
  }

  if (weavoApp?.weaves?.[seg1]) {
    return { type: "weave", weaveId: seg1, schemaId: null };
  }

  const defaultWeave = weavoApp?.defaultWeave;
  if (defaultWeave && seg1) {
    return { type: "weave", weaveId: defaultWeave, schemaId: seg1, legacy: true };
  }

  return { type: "weave", weaveId: defaultWeave ?? "weavo", schemaId: null };
}

export function isPlaygroundRoute(hash = window.location.hash) {
  const route = parseHashRoute(hash);
  return route.type === "tool" && route.tool === PLAYGROUND_ROUTE;
}

export function isThemeEditorRoute(hash = window.location.hash) {
  const route = parseHashRoute(hash);
  return route.type === "tool" && route.tool === THEME_EDITOR_ROUTE;
}

import { isChildSchema, getDefaultRoutableSchemaId } from "./types.js";

/**
 * Resolve active schema id for a weave from the current hash.
 * Child schemas are not routable — fall back to their parent or weave default.
 * @param {import('./types.js').ResolvedWeave | null} weave
 * @param {WeavoAppManifest | null} [weavoApp]
 * @param {string} [hash]
 */
export function getSchemaIdFromHash(weave, weavoApp = null, hash = window.location.hash) {
  if (!weave?.schemas) return null;

  const route = parseHashRoute(hash, weavoApp);

  if (route.type !== "weave" || route.weaveId !== weave.id) {
    return null;
  }

  if (route.schemaId && weave.schemas[route.schemaId]) {
    const entry = weave.schemas[route.schemaId];
    if (isChildSchema(entry)) {
      const parentId = entry.parent;
      if (parentId && weave.schemas[parentId] && !isChildSchema(weave.schemas[parentId])) {
        return parentId;
      }
      return getDefaultRoutableSchemaId(weave);
    }
    return route.schemaId;
  }

  return null;
}

/**
 * Update URL hash to #/{weaveId}/{schemaId}.
 */
export function setWeaveHash(weaveId, schemaId) {
  const next = `#/${weaveId}/${schemaId}`;
  if (window.location.hash !== next) {
    window.history.replaceState(null, "", next);
  }
}

/** @deprecated Use setWeaveHash(weaveId, schemaId) */
export function setSchemaHash(schemaId, weaveId = "weavo") {
  setWeaveHash(weaveId, schemaId);
}
