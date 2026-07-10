import componentsSchema from "./schemas/components.schema.json";

/** Bundled fallback when weave fixture schemas are not loaded yet. */
export const SCHEMA_REGISTRY = {
  components: componentsSchema,
};

export function resolveSchemaRef(schemaRef) {
  if (!schemaRef) return null;
  return SCHEMA_REGISTRY[schemaRef] ?? null;
}
