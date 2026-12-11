import { useEffect, useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { validateSchema } from "../../core/renderer/renderer.jsx";
import { BuilderProvider, useBuilder } from "./BuilderProvider.jsx";
import { ComponentPalette } from "./ComponentPalette.jsx";
import { BuilderCanvas } from "./BuilderCanvas.jsx";
import { PropsPanel } from "./PropsPanel.jsx";
import { PreviewPanel } from "./PreviewPanel.jsx";
import { JsonPanel } from "./JsonPanel.jsx";
import { DataSourcePanel } from "./DataSourcePanel.jsx";
import { DataSourceProvider } from "./DataSourceProvider.jsx";
import { PlaygroundToolbar } from "./PlaygroundToolbar.jsx";
import { PromptPanel } from "./PromptPanel.jsx";
import { playgroundHistoryShortcut } from "./builder-history.js";
import { ROOT_ID, getCatalogEntry, treeToSchema } from "./schema-tree.js";

function resolveTarget(overData) {
  if (!overData) return null;
  if (overData.source === "container") {
    return { containerId: overData.containerId, index: null };
  }
  if (overData.source === "node") {
    return { containerId: overData.parentId, index: overData.index };
  }
  return null;
}

function ValidationPanel({ result }) {
  const { errors, warnings } = result;

  if (errors.length === 0 && warnings.length === 0) {
    return (
      <div className="weavo-pg-validation is-ok">
        <span className="weavo-pg-validation-dot" /> Schema is valid
      </div>
    );
  }

  return (
    <div className="weavo-pg-validation">
      {errors.map((e, i) => (
        <div key={`err-${i}`} className="weavo-pg-validation-item is-error">
          <code>{e.path}</code> {e.message}
        </div>
      ))}
      {warnings.map((w, i) => (
        <div key={`warn-${i}`} className="weavo-pg-validation-item is-warning">
          <code>{w.path}</code> {w.message}
        </div>
      ))}
    </div>
  );
}

function PlaygroundInner() {
  const { nodes, addNode, moveNode, selectedId, undo, redo } = useBuilder();
  const [activeLabel, setActiveLabel] = useState(null);
  const [workspaceMode, setWorkspaceMode] = useState("editor");
  const [view, setView] = useState("props");
  const prevSelected = useRef(null);

  useEffect(() => {
    if (selectedId && selectedId !== prevSelected.current) {
      setView("props");
    }
    prevSelected.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    const onKeyDown = (event) => {
      const action = playgroundHistoryShortcut(event);
      if (!action) return;
      event.preventDefault();
      if (action === "redo") redo();
      else undo();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [undo, redo]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } })
  );

  const schema = useMemo(() => treeToSchema(nodes), [nodes]);
  const validation = useMemo(() => validateSchema(schema), [schema]);

  const handleDragStart = (event) => {
    const data = event.active.data.current;
    if (data?.source === "palette") {
      setActiveLabel(getCatalogEntry(data.nodeType)?.label ?? data.nodeType);
    } else if (data?.source === "node") {
      setActiveLabel(getCatalogEntry(data.nodeType)?.label ?? data.nodeType ?? "Move");
    }
  };

  const handleDragEnd = (event) => {
    setActiveLabel(null);
    const { active, over } = event;
    if (!over) return;

    const activeData = active.data.current;
    const target = resolveTarget(over.data.current) ?? { containerId: ROOT_ID, index: null };

    if (activeData?.source === "palette") {
      addNode(activeData.nodeType, target.containerId, target.index);
      return;
    }

    if (activeData?.source === "node") {
      if (activeData.nodeId === over.id) return;
      moveNode(activeData.nodeId, target.containerId, target.index);
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveLabel(null)}
    >
      <div className="weavo-pg">
        <PlaygroundToolbar
          schema={schema}
          workspaceMode={workspaceMode}
          onWorkspaceModeChange={setWorkspaceMode}
        />

        {workspaceMode === "preview" ? (
          <PreviewPanel schema={schema} nodes={nodes} />
        ) : (
          <div className="weavo-pg-body">
            <ComponentPalette />

            <div className="weavo-pg-center">
              <BuilderCanvas />
              <ValidationPanel result={validation} />
            </div>

            <div className="weavo-pg-right">
              <div className="weavo-pg-tabs">
                <button
                  type="button"
                  className={`weavo-pg-tab${view === "props" ? " is-active" : ""}`}
                  onClick={() => setView("props")}
                >
                  Properties
                </button>
                <button
                  type="button"
                  className={`weavo-pg-tab${view === "json" ? " is-active" : ""}`}
                  onClick={() => setView("json")}
                >
                  JSON
                </button>
                <button
                  type="button"
                  className={`weavo-pg-tab${view === "data" ? " is-active" : ""}`}
                  onClick={() => setView("data")}
                >
                  Data
                </button>
              </div>

              <div className="weavo-pg-right-body">
                {view === "props" && <PropsPanel />}
                {view === "json" && <JsonPanel schema={schema} />}
                {view === "data" && <DataSourcePanel />}
              </div>

              <PromptPanel />
            </div>
          </div>
        )}
      </div>

      <DragOverlay>
        {activeLabel ? <div className="weavo-pg-drag-overlay">{activeLabel}</div> : null}
      </DragOverlay>
    </DndContext>
  );
}

export function PlaygroundPage() {
  return (
    <BuilderProvider>
      <DataSourceProvider>
        <PlaygroundInner />
      </DataSourceProvider>
    </BuilderProvider>
  );
}

export default PlaygroundPage;
