import { createContext, useContext, useMemo, useReducer, useRef, useState } from "react";
import { applyHistory } from "./builder-history.js";
import {
  ROOT_ID,
  addNode,
  moveNode,
  deleteNode,
  updateNodeProps,
  updateNodeText,
  schemaToTree,
} from "./schema-tree.js";

const BuilderContext = createContext(null);

const initialState = {
  nodes: [],
  selectedId: null,
  past: [],
  future: [],
};

function reducer(state, action) {
  switch (action.type) {
    case "ADD": {
      const result = addNode(state.nodes, action.nodeType, action.containerId ?? ROOT_ID, action.index ?? null);
      if (Array.isArray(result)) return state; // unchanged
      return { nodes: result.nodes, selectedId: result.newId };
    }
    case "MOVE": {
      const nodes = moveNode(state.nodes, action.nodeId, action.containerId ?? ROOT_ID, action.index ?? null);
      return { ...state, nodes };
    }
    case "DELETE": {
      const nodes = deleteNode(state.nodes, action.nodeId);
      const selectedId = state.selectedId === action.nodeId ? null : state.selectedId;
      return { nodes, selectedId };
    }
    case "UPDATE_PROPS": {
      const nodes = updateNodeProps(state.nodes, action.nodeId, action.props);
      return { ...state, nodes };
    }
    case "UPDATE_TEXT": {
      const nodes = updateNodeText(state.nodes, action.nodeId, action.text);
      return { ...state, nodes };
    }
    case "SELECT": {
      return { ...state, selectedId: action.nodeId };
    }
    case "LOAD": {
      return { nodes: schemaToTree(action.schema), selectedId: null };
    }
    case "CLEAR": {
      return { nodes: [], selectedId: null };
    }
    default:
      return state;
  }
}

function historyReducer(state, action) {
  return applyHistory(state, action, reducer);
}

export function BuilderProvider({ children }) {
  const [state, dispatch] = useReducer(historyReducer, initialState);
  // True while the canvas holds an AI draft that has not been saved to the weave.
  const [draftPending, setDraftPending] = useState(false);

  // dispatch is stable, so the action creators only need to be built once.
  const actionsRef = useRef(null);
  if (actionsRef.current === null) {
    actionsRef.current = {
      addNode: (nodeType, containerId, index) => dispatch({ type: "ADD", nodeType, containerId, index }),
      moveNode: (nodeId, containerId, index) => dispatch({ type: "MOVE", nodeId, containerId, index }),
      deleteNode: (nodeId) => dispatch({ type: "DELETE", nodeId }),
      updateProps: (nodeId, props) => dispatch({ type: "UPDATE_PROPS", nodeId, props }),
      updateText: (nodeId, text) => dispatch({ type: "UPDATE_TEXT", nodeId, text }),
      select: (nodeId) => dispatch({ type: "SELECT", nodeId }),
      load: (schema) => dispatch({ type: "LOAD", schema }),
      clear: () => dispatch({ type: "CLEAR" }),
      undo: () => dispatch({ type: "UNDO" }),
      redo: () => dispatch({ type: "REDO" }),
    };
  }

  const value = useMemo(
    () => ({
      nodes: state.nodes,
      selectedId: state.selectedId,
      canUndo: state.past.length > 0,
      canRedo: state.future.length > 0,
      draftPending,
      setDraftPending,
      ...actionsRef.current,
    }),
    [state.nodes, state.selectedId, state.past.length, state.future.length, draftPending]
  );

  return <BuilderContext.Provider value={value}>{children}</BuilderContext.Provider>;
}

export function useBuilder() {
  const context = useContext(BuilderContext);
  if (!context) {
    throw new Error("[Weavo] useBuilder must be used within a BuilderProvider");
  }
  return context;
}

export default BuilderContext;
