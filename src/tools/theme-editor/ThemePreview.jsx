import { useMemo } from "react";
import { SchemaPreview } from "../../components/preview/index.js";
import { resolveSchemaRef } from "../../app/schema-registry.js";
import { useWeave } from "../../runtime/WeaveProvider.jsx";

/**
 * Theme editor live preview — uses the weave schema marked `fixture: true`.
 */
export function ThemePreview() {
  const { weave } = useWeave();

  const fixtureSchema = useMemo(() => {
    const entry = Object.values(weave?.schemas ?? {}).find((schema) => schema.fixture);
    return entry?.schema ?? resolveSchemaRef("components");
  }, [weave]);

  return (
    <SchemaPreview
      schema={fixtureSchema}
      schemas={weave?.schemas}
      sandbox
      previewKey="theme-preview"
      className="weavo-te-preview-surface"
    />
  );
}

export default ThemePreview;
