import { useEffect, useState } from "react";
import { validateSchema } from "../../core/renderer/renderer.jsx";
import { fetchWeaveAIStatus, generateSchemaFromPrompt } from "../../runtime/fetchWeave.js";
import { useBuilder } from "./BuilderProvider.jsx";
import { treeToSchema } from "./schema-tree.js";

const STARTERS = [
  { label: "Login form", prompt: "create a login form" },
  { label: "Pricing cards", prompt: "pricing section with three plans" },
  { label: "Data table", prompt: "user table with name, email, and role columns" },
];

const DRAFT_WARNING =
  "Draft, not saved yet. It will be lost if you reload or the server restarts. Press Save to keep it.";
const NOT_CONFIGURED_MESSAGE = "Weavo AI is not configured yet, contact your system manager.";

/**
 * Prompt box for WeavoAI. Sits at the bottom of the right column, visible on every tab.
 * Generated schemas load onto the canvas as an unsaved draft; Save in the toolbar keeps them.
 */
export function PromptPanel() {
  const { nodes, load, draftPending, setDraftPending } = useBuilder();
  const [configured, setConfigured] = useState(null); // null while checking
  const [mode, setMode] = useState("generate");
  const [prompt, setPrompt] = useState("");
  const [bypassCache, setBypassCache] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetchWeaveAIStatus()
      .then((data) => {
        if (!cancelled) setConfigured(data.configured === true);
      })
      .catch(() => {
        if (!cancelled) setConfigured(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Once the draft is saved (or replaced by something else), drop the stale "not saved" message.
  useEffect(() => {
    if (!draftPending) setStatus((current) => (current?.kind === "warning" ? null : current));
  }, [draftPending]);

  // Warn before leaving or reloading while an unsaved AI draft is on the canvas.
  useEffect(() => {
    if (!draftPending) return undefined;
    const onBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [draftPending]);

  if (configured === null) return null;

  if (configured === false) {
    return (
      <div className="weavo-pg-ai weavo-pg-ai-off" role="status">
        {NOT_CONFIGURED_MESSAGE}
      </div>
    );
  }

  const canRefine = nodes.length > 0;

  const handleGenerate = async () => {
    const text = prompt.trim();
    if (!text) {
      setStatus({ kind: "error", message: "Describe the screen first." });
      return;
    }

    if (draftPending && !window.confirm("Replace your unsaved AI draft with a new one?")) {
      return;
    }

    const refine = mode === "refine" && canRefine;
    setBusy(true);
    setStatus({ kind: "info", message: "Generating…" });

    try {
      const { schema, cached } = await generateSchemaFromPrompt({
        prompt: text,
        mode: refine ? "refine" : "generate",
        currentSchema: refine ? treeToSchema(nodes) : null,
        bypassCache,
      });

      const { valid, errors } = validateSchema(schema);
      if (!valid) {
        setStatus({ kind: "error", message: `Draft is not valid: ${errors[0]?.message ?? "unknown error"}` });
        return;
      }

      load(schema);
      setDraftPending(true);
      setStatus({ kind: "warning", message: cached ? `${DRAFT_WARNING} (From cache.)` : DRAFT_WARNING });
    } catch (err) {
      const detail = err.errors?.[0]?.message;
      setStatus({ kind: "error", message: detail ? `${err.message} ${detail}` : err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="weavo-pg-ai" aria-label="Ask Weavo AI">
      <div className="weavo-pg-ai-head">
        <strong className="weavo-pg-ai-title">Ask Weavo AI</strong>
        <div className="weavo-pg-ai-modes" role="group" aria-label="Mode">
          <button
            type="button"
            className={`weavo-pg-ai-mode${mode === "generate" ? " is-active" : ""}`}
            onClick={() => setMode("generate")}
          >
            New page
          </button>
          <button
            type="button"
            className={`weavo-pg-ai-mode${mode === "refine" && canRefine ? " is-active" : ""}`}
            onClick={() => setMode("refine")}
            disabled={!canRefine}
            title={canRefine ? "Change the current canvas" : "Add components first"}
          >
            Refine canvas
          </button>
        </div>
      </div>

      <div className="weavo-pg-ai-chips">
        {STARTERS.map((starter) => (
          <button
            key={starter.label}
            type="button"
            className="weavo-pg-ai-chip"
            onClick={() => setPrompt(starter.prompt)}
            disabled={busy}
          >
            {starter.label}
          </button>
        ))}
      </div>

      <textarea
        className="weavo-pg-ai-input"
        rows={2}
        placeholder={mode === "refine" && canRefine ? "e.g. add a forgot password link" : "e.g. create a login form"}
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        disabled={busy}
        aria-label="Describe the screen"
      />

      <div className="weavo-pg-ai-actions">
        <label className="weavo-pg-check">
          <input type="checkbox" checked={bypassCache} onChange={(e) => setBypassCache(e.target.checked)} />
          Regenerate
        </label>
        <button type="button" className="weavo-btn weavo-btn-primary sm" onClick={handleGenerate} disabled={busy}>
          {busy ? "Generating…" : "Generate"}
        </button>
      </div>

      {status && <div className={`weavo-pg-status weavo-pg-status-${status.kind}`}>{status.message}</div>}
    </section>
  );
}

export default PromptPanel;
