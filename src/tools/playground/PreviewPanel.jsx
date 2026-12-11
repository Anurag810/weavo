import { useMemo, useState } from "react";
import { PreviewContext, SchemaPreview } from "../../components/preview/index.js";
import { builderRevision } from "../../components/preview/preview-utils.js";
import { useWeave } from "../../runtime/WeaveProvider.jsx";
import { useDataSource } from "./DataSourceProvider.jsx";

const VIEWPORTS = [
  { id: "desktop", label: "Desktop", width: "100%" },
  { id: "tablet", label: "Tablet", width: "768px" },
  { id: "mobile", label: "Mobile", width: "390px" },
];

export function PreviewPanel({ schema, nodes }) {
  const { weave } = useWeave();
  const { data } = useDataSource();
  const [viewport, setViewport] = useState("desktop");
  const revision = useMemo(() => builderRevision(nodes), [nodes]);
  const activeViewport = VIEWPORTS.find((v) => v.id === viewport) ?? VIEWPORTS[0];

  return (
    <PreviewContext.Provider value={{ data }}>
      <div className="weavo-pg-preview-stage">
        <div className="weavo-pg-preview-bar">
          <div className="weavo-pg-segmented" role="group" aria-label="Preview viewport width">
            {VIEWPORTS.map((v) => (
              <button
                key={v.id}
                type="button"
                className={`weavo-pg-segmented-btn${viewport === v.id ? " is-active" : ""}`}
                onClick={() => setViewport(v.id)}
              >
                {v.label}
              </button>
            ))}
          </div>
          <span className="weavo-pg-preview-meta">{activeViewport.width}</span>
        </div>

        <div className="weavo-pg-preview-scroll">
          <div
            className={`weavo-pg-preview-frame${viewport !== "desktop" ? " is-constrained" : ""}`}
            style={{ maxWidth: activeViewport.width }}
          >
            <SchemaPreview
              schema={schema}
              schemas={weave?.schemas ?? null}
              revision={revision}
              emptyMessage="Your preview will appear here as you add components."
              previewKey="pg-preview"
              className="weavo-schema-preview-surface--framed"
            />
          </div>
        </div>
      </div>
    </PreviewContext.Provider>
  );
}

export default PreviewPanel;
