import { SchemaPreview } from "../components/preview/index.js";

/**
 * Theme editor live preview — same components demo schema as #/components.
 */
export function ThemePreview() {
  return (
    <SchemaPreview
      schemaRef="components"
      sandbox
      previewKey="theme-preview"
      className="weavo-te-preview-surface"
    />
  );
}

export default ThemePreview;
