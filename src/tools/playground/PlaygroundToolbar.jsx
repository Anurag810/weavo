import { useRef, useState } from "react";
import { validateSchema } from "../../core/renderer/renderer.jsx";
import { saveSchema } from "../../runtime/fetchWeave.js";
import { useWeavoApp } from "../../runtime/WeavoAppProvider.jsx";
import { useWeave } from "../../runtime/WeaveProvider.jsx";
import { useBuilder } from "./BuilderProvider.jsx";
import { downloadSchemaFile, parseSchemaFile, schemaIdFromFilename } from "./schema-file.js";

const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

export function PlaygroundToolbar({ schema }) {
  const { weave } = useWeave();
  const { reloadWeave } = useWeavoApp();
  const { load, clear, undo, redo, canUndo, canRedo, nodes } = useBuilder();

  const [schemaId, setSchemaId] = useState("");
  const [title, setTitle] = useState("");
  const [asChild, setAsChild] = useState(false);
  const [parentId, setParentId] = useState("");
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);
  const importRef = useRef(null);

  const existingSchemas = Object.entries(weave.schemas ?? {});
  const pageSchemas = existingSchemas.filter(([, entry]) => entry?.isChild !== true);

  const loadExisting = (id) => {
    if (!id) return;
    const entry = weave.schemas[id];
    if (entry?.schema) {
      load(entry.schema);
      setSchemaId(id);
      setTitle(entry.title ?? id);
      setAsChild(entry.isChild === true);
      setParentId(entry.parent ?? "");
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

      load(imported);
      const id = schemaIdFromFilename(file.name);
      if (id) {
        setSchemaId(id);
        setTitle((current) => current || id);
      }
      setAsChild(false);
      setParentId("");
      setStatus({ kind: "success", message: `Imported ${file.name}.` });
    } catch (err) {
      setStatus({ kind: "error", message: err.message });
    }
  };

  const handleSave = async () => {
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

      try {
        await reloadWeave();
        const attached = result.isChild && result.parent ? ` Attached to "${result.parent}".` : "";
        setStatus({
          kind: "success",
          message: `Saved ${result.file}.${attached} Weave refreshed — it is in "Load schema…".`,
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

  return (
    <div className="weavo-pg-toolbar">
      <div className="weavo-pg-toolbar-group">
        <span className="weavo-pg-brand">Weavo Playground</span>
        <a className="weavo-pg-tool-link" href="#/theme-editor">
          Theme Editor
        </a>
      </div>

      <div className="weavo-pg-toolbar-group">
        <select
          className="weavo-pg-field-input"
          defaultValue=""
          onChange={(e) => loadExisting(e.target.value)}
          aria-label="Load existing schema"
        >
          <option value="">Load schema…</option>
          {existingSchemas.map(([id, entry]) => (
            <option key={id} value={id}>
              {entry.isChild ? `${entry.title ?? id} (child)` : (entry.title ?? id)}
            </option>
          ))}
        </select>

        <input
          className="weavo-pg-field-input"
          placeholder="schema-id"
          value={schemaId}
          onChange={(e) => setSchemaId(e.target.value)}
        />
        <input
          className="weavo-pg-field-input"
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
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
            className="weavo-pg-field-input"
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
      </div>

      <div className="weavo-pg-toolbar-group weavo-pg-toolbar-actions">
        <button type="button" className="weavo-btn weavo-btn-default sm" onClick={undo} disabled={!canUndo}>
          Undo
        </button>
        <button type="button" className="weavo-btn weavo-btn-default sm" onClick={redo} disabled={!canRedo}>
          Redo
        </button>
        <button type="button" className="weavo-btn weavo-btn-default sm" onClick={clear}>
          Clear
        </button>
        <input
          ref={importRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={handleImport}
        />
        <button
          type="button"
          className="weavo-btn weavo-btn-default sm"
          onClick={() => importRef.current?.click()}
        >
          Import
        </button>
        <button
          type="button"
          className="weavo-btn weavo-btn-default sm"
          disabled={nodes.length === 0}
          onClick={() => {
            const name = downloadSchemaFile(schema, schemaId);
            setStatus({ kind: "success", message: `Exported ${name}.` });
          }}
        >
          Export
        </button>
        <button
          type="button"
          className="weavo-btn weavo-btn-primary sm"
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? "Saving…" : "Save"}
        </button>
      </div>

      {status && (
        <div className={`weavo-pg-status weavo-pg-status-${status.kind}`}>{status.message}</div>
      )}
    </div>
  );
}

export default PlaygroundToolbar;
