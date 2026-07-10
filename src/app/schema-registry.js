/**
 * Bundled fallback for tool previews when the weave is not loaded yet.
 * Prefer weave.schemas (with SchemaRef children) via ThemePreview.
 * This parent-only tree needs a schemas map to resolve SchemaRefs.
 */
import componentsSchema from "./schemas/components.schema.json";

export const SCHEMA_REGISTRY = {
  components: componentsSchema,
};

export function resolveSchemaRef(schemaRef) {
  if (!schemaRef) return null;
  return SCHEMA_REGISTRY[schemaRef] ?? null;
}
