import { useEffect, useState } from "react";
import { ColorInput } from "../../components/ui/ColorInput.jsx";
import { Field } from "../../components/ui/Field.jsx";
import { Panel } from "../../components/ui/Panel.jsx";
import { useTheme } from "../../core/themes/ThemeProvider.jsx";
import { applyTheme, getStoredThemeId } from "../../core/themes/apply-theme.js";
import { ThemePreview } from "./ThemePreview.jsx";
import {
  BASIC_TOKEN_GROUPS,
  createEmptyDraft,
  downloadThemeJson,
  labelForToken,
  themeToDraft,
} from "./theme-utils.js";

const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

export function ThemeEditorPage() {
  const { themes, saveTheme, deleteTheme, previewThemeDraft, setTheme } = useTheme();
  const [draft, setDraft] = useState(() => createEmptyDraft());
  const [status, setStatus] = useState(null);

  const customThemes = themes.filter((t) => t.type === "custom");

  useEffect(() => {
    previewThemeDraft(draft);
  }, [draft, previewThemeDraft]);

  useEffect(() => {
    return () => {
      applyTheme(getStoredThemeId(), { persist: false });
    };
  }, []);

  const updateToken = (key, value) => {
    setDraft((prev) => {
      const tokens = { ...prev.tokens };
      if (!value) delete tokens[key];
      else tokens[key] = value;
      return { ...prev, tokens };
    });
  };

  const loadTheme = (id) => {
    const theme = themes.find((t) => t.id === id);
    if (theme) {
      setDraft(themeToDraft(theme));
      setStatus({ kind: "info", message: `Editing "${id}"` });
    }
  };

  const handleSave = () => {
    const id = draft.id.trim().toLowerCase();
    if (!SLUG_PATTERN.test(id)) {
      setStatus({ kind: "error", message: "Theme id must be lowercase letters, numbers, and dashes." });
      return;
    }
    if (!draft.name.trim()) {
      setStatus({ kind: "error", message: "Theme name is required." });
      return;
    }

    const saved = saveTheme({
      id,
      name: draft.name.trim(),
      extends: draft.extends,
      version: draft.version ?? 1,
      tokens: draft.tokens,
    });

    setDraft(themeToDraft(saved));
    setStatus({ kind: "success", message: `Saved theme "${saved.id}"` });
  };

  const handleExport = () => {
    const id = draft.id.trim().toLowerCase();
    if (!id) {
      setStatus({ kind: "error", message: "Set a theme id before exporting." });
      return;
    }
    downloadThemeJson({
      id,
      name: draft.name.trim() || id,
      extends: draft.extends,
      version: draft.version ?? 1,
      tokens: draft.tokens,
    });
    setStatus({ kind: "success", message: `Exported ${id}.theme.json` });
  };

  const handleImport = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        setDraft(themeToDraft(parsed));
        setStatus({ kind: "success", message: `Imported "${parsed.id ?? file.name}"` });
      } catch {
        setStatus({ kind: "error", message: "Invalid theme JSON file." });
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  };

  const handleDelete = () => {
    const id = draft.id.trim().toLowerCase();
    if (!id || !customThemes.some((t) => t.id === id)) return;
    if (!window.confirm(`Delete theme "${id}"?`)) return;
    deleteTheme(id);
    setDraft(createEmptyDraft());
    setStatus({ kind: "info", message: `Deleted "${id}"` });
  };

  return (
    <div className="weavo-te">
      <header className="weavo-te-toolbar">
        <span className="weavo-te-brand">Weavo Theme Editor</span>
        <a className="weavo-te-tool-link" href="#/playground">
          Playground
        </a>
        <div className="weavo-te-toolbar-actions">
          <select
            className="weavo-field-input"
            value=""
            onChange={(e) => {
              if (e.target.value) loadTheme(e.target.value);
            }}
            aria-label="Load theme"
          >
            <option value="">Load theme…</option>
            {customThemes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <button type="button" className="weavo-btn weavo-btn-default sm" onClick={() => setDraft(createEmptyDraft())}>
            New
          </button>
          <button type="button" className="weavo-btn weavo-btn-primary sm" onClick={handleSave}>
            Save
          </button>
        </div>
        {status && <div className={`weavo-te-status weavo-te-status-${status.kind}`}>{status.message}</div>}
      </header>

      <div className="weavo-te-body">
        <aside className="weavo-te-form">
          <Panel title="Theme" as="div" className="weavo-te-form-panel">

          <Field label="Theme id">
            <input
              className="weavo-field-input"
              value={draft.id}
              onChange={(e) => setDraft((p) => ({ ...p, id: e.target.value }))}
              placeholder="ocean"
            />
          </Field>

          <Field label="Name">
            <input
              className="weavo-field-input"
              value={draft.name}
              onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
              placeholder="Ocean"
            />
          </Field>

          <Field label="Extends">
            <select
              className="weavo-field-input"
              value={draft.extends}
              onChange={(e) => setDraft((p) => ({ ...p, extends: e.target.value }))}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </Field>

          {BASIC_TOKEN_GROUPS.map((group) => (
            <div key={group.label} className="weavo-te-token-group">
              <span className="weavo-te-group-label">{group.label}</span>
              {group.keys.map((key) => (
                <ColorInput
                  key={key}
                  label={labelForToken(key)}
                  value={draft.tokens[key] ?? ""}
                  placeholder={key}
                  onChange={(value) => updateToken(key, value)}
                />
              ))}
            </div>
          ))}

          <div className="weavo-te-form-actions">
            <button type="button" className="weavo-btn weavo-btn-default sm" onClick={handleExport}>
              Export JSON
            </button>
            <label className="weavo-btn weavo-btn-default sm weavo-te-import-btn">
              Import JSON
              <input type="file" accept="application/json,.json" hidden onChange={handleImport} />
            </label>
            {customThemes.some((t) => t.id === draft.id.trim().toLowerCase()) && (
              <button type="button" className="weavo-btn weavo-btn-default sm" onClick={handleDelete}>
                Delete
              </button>
            )}
          </div>

          <div className="weavo-te-apply-builtins">
            <span className="weavo-te-group-label">Built-in preview</span>
            <div className="weavo-te-preview-row">
              <button type="button" className="weavo-btn weavo-btn-default sm" onClick={() => setTheme("light")}>
                Apply Light
              </button>
              <button type="button" className="weavo-btn weavo-btn-default sm" onClick={() => setTheme("dark")}>
                Apply Dark
              </button>
            </div>
          </div>
          </Panel>
        </aside>

        <Panel title="Live preview" as="main" className="weavo-te-preview">
          <p className="weavo-te-hint">Changes apply instantly. Save to persist this theme to the registry.</p>
          <ThemePreview />
        </Panel>
      </div>
    </div>
  );
}

export default ThemeEditorPage;
