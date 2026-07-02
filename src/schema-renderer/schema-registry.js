import componentsSchema from "../builder/mock-schemas/components.schema.json";
import landingSchema from "../builder/mock-schemas/landing.schema.json";
import searchSchema from "../builder/mock-schemas/search.schema.json";

/** Bundled demo schemas addressable by id from JSON (`schemaRef`). */
export const SCHEMA_REGISTRY = {
  components: componentsSchema,
  landing: landingSchema,
  search: searchSchema,
};

export function resolveSchemaRef(schemaRef) {
  if (!schemaRef) return null;
  return SCHEMA_REGISTRY[schemaRef] ?? null;
}
