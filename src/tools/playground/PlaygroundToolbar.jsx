import { useEffect, useRef, useState } from "react";
import { validateSchema } from "../../core/renderer/renderer.jsx";
import { saveSchema } from "../../runtime/fetchWeave.js";
import { useWeavoApp } from "../../runtime/WeavoAppProvider.jsx";
import { useWeave } from "../../runtime/WeaveProvider.jsx";
import { useBuilder } from "./BuilderProvider.jsx";
import { downloadSchemaFile, parseSchemaFile, schemaIdFromFilename } from "./schema-file.js";

const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
const DRAFT_REPLACE_MESSAGE = "Your AI draft is not saved yet. Replacing the canvas will lose it. Continue?";

export function PlaygroundToolbar({ schema, workspaceMode, onWorkspaceModeChange }) {
  const { weave } = useWeave();
  const { reloadWeave } = useWeavoApp();
  const { load, clear, undo, redo, canUndo, canRedo, nodes, draftPending, setDraftPending } = useBuilder();

  const [schemaId, setSchemaId] = useState("");
  const [title, setTitle] = useState("");
  const [asChild, setAsChild] = useState(false);
  const [parentId, setParentId] = useState("");
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);
  const [openMenu, setOpenMenu] = useState(null); // null | "file" | "save"

  const importRef = useRef(null);
  const menusRef = useRef(null);

  const existingSchemas = Object.entries(weave.schemas ?? {});
  const pageSchemas = existingSchemas.filter(([, entry]) => entry?.isChild !== true);

  useEffect(() => {
    if (!openMenu) return undefined;
    const onPointerDown = (event) => {
      if (menusRef.current && !menusRef.current.contains(event.target)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpenMenu(null);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [openMenu]);

  const loadExisting = (id) => {
    if (!id) return;
    const entry = weave.schemas[id];
    if (entry?.schema) {
      if (draftPending && !window.confirm(DRAFT_REPLACE_MESSAGE)) return;
      load(entry.schema);
      setDraftPending(false);
      setSchemaId(id);
      setTitle(entry.title ?? id);
      setAsChild(entry.isChild === true);
      setParentId(entry.parent ?? "");
      setOpenMenu(null);
      setStatus({ kind: "info", message: `Loaded "${id}" for editing.` });
    }
  };

  const handleImport = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const imported = parseSchemaFile(await file.text());
      const { valid, errors } = validateSchema(imported);
      if (!valid) {
        setStatus({
          kind: "error",
          message: `Import rejected: ${errors[0]?.message ?? "invalid schema"}`,
        });
        return;
      }

      if (draftPending && !window.confirm(DRAFT_REPLACE_MESSAGE)) return;
      load(imported);
      setDraftPending(false);
      const id = schemaIdFromFilename(file.name);
      if (id) {
        setSchemaId(id);
        setTitle((current) => current || id);
      }
      setAsChild(false);
      setParentId("");
      setOpenMenu(null);
      setStatus({ kind: "success", message: `Imported ${file.name}.` });
    } catch (err) {
      setStatus({ kind: "error", message: err.message });
    }
  };

  const handleSave = async (event) => {
    event?.preventDefault();
    const id = schemaId.trim().toLowerCase();

    if (!SLUG_PATTERN.test(id)) {
      setStatus({ kind: "error", message: "Schema id must be lowercase letters, numbers, and dashes." });
      return;
    }

    if (nodes.length === 0) {
      setStatus({ kind: "error", message: "Add at least one component before saving." });
      return;
    }

    const { valid, errors } = validateSchema(schema);
    if (!valid) {
      setStatus({ kind: "error", message: `Schema is invalid: ${errors[0]?.message ?? "unknown error"}` });
      return;
    }

    setSaving(true);
    setStatus({ kind: "info", message: "Saving…" });

    try {
      const result = await saveSchema(weave.id, {
        schemaId: id,
        title: title.trim() || id,
        schema,
        isChild: asChild,
        parent: asChild ? parentId || null : null,
      });
      setDraftPending(false);
      setOpenMenu(null);

      try {
        await reloadWeave();
        const attached = result.isChild && result.parent ? ` Attached to "${result.parent}".` : "";
        setStatus({
          kind: "success",
          message: `Saved ${result.file}.${attached} Weave refreshed — it is in File → Load schema.`,
        });
      } catch (reloadErr) {
        setStatus({
          kind: "success",
          message: `Saved ${result.file}, but the weave did not refresh: ${reloadErr.message}`,
        });
      }
    } catch (err) {
      setStatus({ kind: "error", message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleClear = () => {
    if (draftPending && !window.confirm(DRAFT_REPLACE_MESSAGE)) return;
    clear();
    setDraftPending(false);
    setOpenMenu(null);
  };

  const handleExport = () => {
    const name = downloadSchemaFile(schema, schemaId);
    setOpenMenu(null);
    setStatus({ kind: "success", message: `Exported ${name}.` });
  };

  const currentLabel = title.trim() || schemaId.trim() || "Untitled";

  return (
    <div className="weavo-pg-toolbar">
      <div className="weavo-pg-toolbar-group">
        <span className="weavo-pg-brand">Weavo Playground</span>
        <a className="weavo-pg-tool-link" href="#/theme-editor">
          Theme Editor
        </a>
        <span className="weavo-pg-schema-pill" title={schemaId || "Unsaved schema"}>
          {currentLabel}
          {draftPending && <span className="weavo-pg-draft-dot" aria-label="Unsaved AI draft" />}
        </span>
      </div>

      <div className="weavo-pg-toolbar-center">
        <div className="weavo-pg-segmented" role="group" aria-label="Workspace mode">
          <button
            type="button"
            className={`weavo-pg-segmented-btn${workspaceMode === "editor" ? " is-active" : ""}`}
            onClick={() => onWorkspaceModeChange("editor")}
          >
            Editor
          </button>
          <button
            type="button"
            className={`weavo-pg-segmented-btn${workspaceMode === "preview" ? " is-active" : ""}`}
            onClick={() => onWorkspaceModeChange("preview")}
          >
            Preview
          </button>
        </div>
      </div>

      <div className="weavo-pg-toolbar-group weavo-pg-toolbar-actions" ref={menusRef}>
        <button type="button" className="weavo-btn weavo-btn-default sm" onClick={undo} disabled={!canUndo}>
          Undo
        </button>
        <button type="button" className="weavo-btn weavo-btn-default sm" onClick={redo} disabled={!canRedo}>
          Redo
        </button>

        <input
          ref={importRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={handleImport}
        />

        <div className="weavo-pg-menu-wrap">
          <button
            type="button"
            className={`weavo-btn weavo-btn-default sm${openMenu === "file" ? " is-open" : ""}`}
            aria-expanded={openMenu === "file"}
            onClick={() => setOpenMenu((cur) => (cur === "file" ? null : "file"))}
          >
            File ▾
          </button>

          {openMenu === "file" && (
            <div className="weavo-pg-menu" role="menu">
              <div className="weavo-pg-menu-section">
                <label className="weavo-pg-menu-label" htmlFor="pg-load-schema">
                  Load schema
                </label>
                <select
                  id="pg-load-schema"
                  className="weavo-pg-field-input weavo-pg-menu-select"
                  defaultValue=""
                  onChange={(e) => loadExisting(e.target.value)}
                >
                  <option value="">Choose a schema…</option>
                  {existingSchemas.map(([id, entry]) => (
                    <option key={id} value={id}>
                      {entry.isChild ? `${entry.title ?? id} (child)` : (entry.title ?? id)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="weavo-pg-menu-divider" />

              <button
                type="button"
                className="weavo-pg-menu-item"
                role="menuitem"
                onClick={() => importRef.current?.click()}
              >
                Import JSON…
              </button>
              <button
                type="button"
                className="weavo-pg-menu-item"
                role="menuitem"
                disabled={nodes.length === 0}
                onClick={handleExport}
              >
                Export JSON
              </button>

              <div className="weavo-pg-menu-divider" />

              <button
                type="button"
                className="weavo-pg-menu-item is-danger"
                role="menuitem"
                disabled={nodes.length === 0}
                onClick={handleClear}
              >
                Clear canvas
              </button>
            </div>
          )}
        </div>

        <div className="weavo-pg-menu-wrap">
          <button
            type="button"
            className="weavo-btn weavo-btn-primary sm"
            aria-expanded={openMenu === "save"}
            onClick={() => setOpenMenu((cur) => (cur === "save" ? null : "save"))}
            disabled={saving}
          >
            {saving ? "Saving…" : "Save ▾"}
          </button>

          {openMenu === "save" && (
            <form className="weavo-pg-menu weavo-pg-save-popover" onSubmit={handleSave}>
              <div className="weavo-pg-popover-field">
                <label className="weavo-pg-menu-label" htmlFor="pg-schema-id">
                  Schema ID
                </label>
                <input
                  id="pg-schema-id"
                  className="weavo-pg-field-input"
                  placeholder="e.g. login-page"
                  value={schemaId}
                  onChange={(e) => setSchemaId(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="weavo-pg-popover-field">
                <label className="weavo-pg-menu-label" htmlFor="pg-schema-title">
                  Title
                </label>
                <input
                  id="pg-schema-title"
                  className="weavo-pg-field-input"
                  placeholder="Login Page"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <label className="weavo-pg-check">
                <input
                  type="checkbox"
                  checked={asChild}
                  onChange={(e) => {
                    setAsChild(e.target.checked);
                    if (!e.target.checked) setParentId("");
                  }}
                />
                Child schema
              </label>

              {asChild && (
                <select
                  className="weavo-pg-field-input weavo-pg-menu-select"
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                  aria-label="Attach to page"
                >
                  <option value="">Shared (no page)</option>
                  {pageSchemas.map(([id, entry]) => (
                    <option key={id} value={id}>
                      Attach to {entry.title ?? id}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="submit"
                className="weavo-btn weavo-btn-primary sm weavo-pg-save-submit"
                disabled={saving}
              >
                {saving ? "Saving…" : "Save schema"}
              </button>
            </form>
          )}
        </div>
      </div>

      {status && (
        <div className={`weavo-pg-status weavo-pg-status-${status.kind}`}>
          <span>{status.message}</span>
          <button
            type="button"
            className="weavo-pg-status-close"
            aria-label="Dismiss"
            onClick={() => setStatus(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}

export default PlaygroundToolbar;
