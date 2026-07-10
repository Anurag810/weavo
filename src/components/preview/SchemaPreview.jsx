import { useMemo } from "react";
import { renderNode } from "../../core/renderer/renderer.jsx";
import { resolveSchemaRef } from "../../app/schema-registry.js";
import { PreviewBoundary } from "./PreviewBoundary.jsx";
import {
  PreviewRenderContext,
  usePreviewContext,
  usePreviewRenderDepth,
} from "./PreviewContext.jsx";

const SANDBOX_CONTEXT = {
  setActiveSchema: () => {},
  setTheme: () => {},
};

function blockHashNavigation(event) {
  const anchor = event.target.closest('a[href^="#"]');
  if (anchor) event.preventDefault();
}

function isSchemaEmpty(schema) {
  return !schema?.children?.[0]?.children?.length;
}

/**
 * Renders a Weavo schema inside a preview surface.
 * Tool/runtime component — used by PreviewPanel and ThemePreview, not page JSON.
 */
export function SchemaPreview({
  schema: schemaProp,
  schemaRef,
  schemas = null,
  sandbox = false,
  emptyMessage = "Nothing to preview yet.",
  previewKey = "schema-preview",
  revision,
  className = "",
  ...props
}) {
  const parentDepth = usePreviewRenderDepth();
  const { data } = usePreviewContext();
  const schema = schemaProp ?? resolveSchemaRef(schemaRef);

  const isSandbox = sandbox === true || sandbox === "true";

  const renderContext = useMemo(() => {
    const base = {
      ...(data != null ? { data } : {}),
      ...(schemas != null ? { schemas } : {}),
    };
    return isSandbox ? { ...base, ...SANDBOX_CONTEXT } : base;
  }, [data, isSandbox, schemas]);

  const resetKey = `${previewKey}::${revision ?? schemaRef ?? "inline"}`;

  const surfaceClass = ["weavo-schema-preview-surface", className].filter(Boolean).join(" ");

  if (parentDepth > 0) {
    return (
      <div className="weavo-schema-preview-error" {...props}>
        SchemaPreview cannot be nested inside another preview.
      </div>
    );
  }

  if (!schema || isSchemaEmpty(schema)) {
    return (
      <div className={surfaceClass} {...props}>
        <p className="weavo-schema-preview-empty">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <PreviewRenderContext.Provider value={parentDepth + 1}>
      <div
        className={surfaceClass}
        onClickCapture={isSandbox ? blockHashNavigation : undefined}
        {...props}
      >
        <PreviewBoundary resetKey={resetKey}>
          {renderNode(schema, previewKey, renderContext)}
        </PreviewBoundary>
      </div>
    </PreviewRenderContext.Provider>
  );
}

export default SchemaPreview;
