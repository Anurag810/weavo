/**
 * @typedef {Object} WeaveSchemaEntry
 * @property {string} title
 * @property {string} file
 * @property {boolean} [fixture] — tool preview only (e.g. theme editor)
 * @property {boolean} [isChild] — composition fragment; not a top-level page route
 * @property {string} [parent] — optional owning page id; omit for shared children reused by multiple pages
 */

/**
 * @typedef {Object} WeaveManifest
 * @property {string} id
 * @property {string} [name]
 * @property {string} [default]
 * @property {Record<string, WeaveSchemaEntry>} schemas
 */

/**
 * @typedef {Object} ResolvedSchema
 * @property {string} id
 * @property {string} title
 * @property {string} file
 * @property {boolean} [fixture]
 * @property {boolean} [isChild]
 * @property {string} [parent]
 * @property {Object} schema
 */

/**
 * @typedef {Object} ResolvedWeave
 * @property {string} id
 * @property {string} name
 * @property {string} default
 * @property {Record<string, ResolvedSchema>} schemas
 */

/**
 * @typedef {Object} WeaveContextValue
 * @property {import('./types.js').ResolvedWeave} weave
 * @property {string} activeSchemaId
 * @property {import('./types.js').ResolvedSchema} activeSchema
 * @property {(schemaId: string) => void} setActiveSchema
 * @property {string[]} schemaIds
 */

/** True when a resolved schema (or manifest entry) is a child fragment. */
export function isChildSchema(entry) {
  return entry?.isChild === true;
}

/** First routable (non-child) schema id, preferring weave.default. */
export function getDefaultRoutableSchemaId(weave) {
  if (!weave?.schemas) return null;
  const preferred = weave.default;
  if (preferred && weave.schemas[preferred] && !isChildSchema(weave.schemas[preferred])) {
    return preferred;
  }
  return Object.keys(weave.schemas).find((id) => !isChildSchema(weave.schemas[id])) ?? null;
}

export {};
