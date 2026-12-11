export const HISTORY_LIMIT = 50;

/**
 * Playground history shortcut while focus is outside text fields.
 * Returns "undo", "redo", or null.
 */
export function playgroundHistoryShortcut(event) {
  const tag = event?.target?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || event?.target?.isContentEditable) return null;
  if (!(event?.metaKey || event?.ctrlKey)) return null;

  const key = String(event.key ?? "").toLowerCase();
  if (key === "y") return "redo";
  if (key === "z") return event.shiftKey ? "redo" : "undo";
  return null;
}

/**
 * Wraps canvas reducer state with past/future stacks.
 * Selection changes are not history entries.
 */
export function applyHistory(state, action, reduceCanvas) {
  if (action.type === "UNDO") {
    if (state.past.length === 0) return state;
    const previous = state.past[state.past.length - 1];
    return {
      nodes: previous.nodes,
      selectedId: previous.selectedId,
      past: state.past.slice(0, -1),
      future: [{ nodes: state.nodes, selectedId: state.selectedId }, ...state.future],
    };
  }

  if (action.type === "REDO") {
    if (state.future.length === 0) return state;
    const next = state.future[0];
    return {
      nodes: next.nodes,
      selectedId: next.selectedId,
      past: [...state.past, { nodes: state.nodes, selectedId: state.selectedId }],
      future: state.future.slice(1),
    };
  }

  const current = { nodes: state.nodes, selectedId: state.selectedId };
  const next = reduceCanvas(current, action);
  if (next.nodes === current.nodes && next.selectedId === current.selectedId) {
    return state;
  }

  if (action.type === "SELECT") {
    return { ...state, selectedId: next.selectedId };
  }

  const past = [...state.past, current];
  if (past.length > HISTORY_LIMIT) past.shift();

  return {
    nodes: next.nodes,
    selectedId: next.selectedId,
    past,
    future: [],
  };
}
