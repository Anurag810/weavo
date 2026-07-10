import { useMemo } from "react";
import { PreviewContext, SchemaPreview } from "../../components/preview/index.js";
import { builderRevision } from "../../components/preview/preview-utils.js";
import { Panel } from "../../components/ui/Panel.jsx";
import { useDataSource } from "./DataSourceProvider.jsx";

export function PreviewPanel({ schema, nodes }) {
  const { data } = useDataSource();
  const revision = useMemo(() => builderRevision(nodes), [nodes]);

  return (
    <PreviewContext.Provider value={{ data }}>
      <Panel title="Live Preview" className="weavo-pg-preview">
        <SchemaPreview
          schema={schema}
          revision={revision}
          emptyMessage="Your preview will appear here as you add components."
          previewKey="pg-preview"
          className="weavo-schema-preview-surface--framed"
        />
      </Panel>
    </PreviewContext.Provider>
  );
}

export default PreviewPanel;
