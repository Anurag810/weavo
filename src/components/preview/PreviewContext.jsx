import { createContext, useContext } from "react";

/** Template data for previews (`{{ data.x }}` bindings). */
export const PreviewContext = createContext(null);

export function usePreviewContext() {
  return useContext(PreviewContext) ?? {};
}

/** Nesting depth while rendering inside a SchemaPreview (prevents recursive freeze). */
export const PreviewRenderContext = createContext(0);

export function usePreviewRenderDepth() {
  return useContext(PreviewRenderContext);
}
