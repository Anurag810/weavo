import { useEffect, useMemo, useState } from "react";
import { renderNode, validateSchema } from "../core/renderer/renderer.jsx";
import { Modal } from "../components/ui";
import { useWeave } from "./WeaveProvider.jsx";
import { useTheme } from "../core/themes/ThemeProvider.jsx";
import { isPlaygroundRoute, isThemeEditorRoute } from "./hash-routing.js";
import { useWeavoApp } from "./WeavoAppProvider.jsx";
import { PlaygroundPage } from "../tools/playground/index.js";
import { ThemeEditorPage } from "../tools/theme-editor/index.js";

/**
 * Renders the active schema from the current Weave context.
 */
export function SchemaRenderer() {
  const [toolRoute, setToolRoute] = useState(() => {
    if (isPlaygroundRoute()) return "playground";
    if (isThemeEditorRoute()) return "theme-editor";
    return null;
  });

  useEffect(() => {
    const sync = () => {
      if (isPlaygroundRoute()) setToolRoute("playground");
      else if (isThemeEditorRoute()) setToolRoute("theme-editor");
      else setToolRoute(null);
    };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const {
    activeSchema,
    activeSchemaId,
    setActiveSchema,
    showModal,
    closeModal,
    modal,
    weave,
    login,
    logout,
    isLoggedIn,
    userDetails,
  } = useWeave();
  const { setActiveWeave } = useWeavoApp();
  const { themeId, setTheme } = useTheme();

  const context = useMemo(
    () => ({
      weaveId: weave.id,
      schemaId: activeSchemaId,
      setActiveSchema,
      setActiveWeave,
      showModal,
      closeModal,
      login,
      logout,
      isLoggedIn,
      userDetails,
      schemas: weave.schemas,
      themeId,
      setTheme,
    }),
    [
      weave.id,
      activeSchemaId,
      setActiveSchema,
      setActiveWeave,
      showModal,
      closeModal,
      login,
      logout,
      isLoggedIn,
      userDetails,
      weave.schemas,
      themeId,
      setTheme,
    ]
  );

  if (toolRoute === "playground") {
    return <PlaygroundPage />;
  }

  if (toolRoute === "theme-editor") {
    return <ThemeEditorPage />;
  }

  if (!activeSchema?.schema) {
    return null;
  }

  const { valid, errors } = validateSchema(activeSchema.schema);
  if (!valid) {
    console.warn("[Weavo] Invalid schema:", errors);
    return null;
  }

  return (
    <>
      {renderNode(activeSchema.schema, activeSchemaId, context)}
      {modal && (
        <Modal defaultOpen onClose={closeModal} size="md" speed="normal">
          <Modal.Header onClose={closeModal}>{modal.header}</Modal.Header>
          <Modal.Body>{renderNode(modal.body, "modal-body", context)}</Modal.Body>
          <Modal.Footer>{renderNode(modal.footer, "modal-footer", context)}</Modal.Footer>
        </Modal>
      )}
    </>
  );
}

export default SchemaRenderer;
