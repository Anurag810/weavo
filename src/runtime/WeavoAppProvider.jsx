import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { fetchWeave } from "./fetchWeave.js";
import { parseHashRoute, setWeaveHash } from "./hash-routing.js";

const WeavoAppContext = createContext(null);

/**
 * Boots a WeavoApp deployment: loads weaves from hash, exposes setActiveWeave.
 */
export function WeavoAppProvider({ weavoApp, children }) {
  const [activeWeave, setActiveWeaveState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadWeaveById = useCallback(
    async (weaveId) => {
      if (!weaveId || !weavoApp?.weaves?.[weaveId]) {
        throw new Error(`[Weavo] Unknown weave "${weaveId}"`);
      }

      setLoading(true);
      setError(null);

      try {
        const weave = await fetchWeave(weaveId);
        setActiveWeaveState(weave);
        return weave;
      } catch (err) {
        setError(err.message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [weavoApp]
  );

  const syncFromHash = useCallback(async () => {
    if (!weavoApp) return;

    const route = parseHashRoute(window.location.hash, weavoApp);

    if (route.type === "tool") {
      await loadWeaveById(weavoApp.defaultWeave);
      return;
    }

    let { weaveId, schemaId, legacy } = route;
    weaveId = weaveId ?? weavoApp.defaultWeave;

    if (!weavoApp.weaves[weaveId]) {
      weaveId = weavoApp.defaultWeave;
      schemaId = null;
    }

    const weave = await loadWeaveById(weaveId);
    const resolvedSchemaId =
      (schemaId && weave.schemas[schemaId] ? schemaId : null) ?? weave.default;

    if (!resolvedSchemaId) {
      return;
    }

    if (legacy || !schemaId || schemaId !== resolvedSchemaId) {
      setWeaveHash(weaveId, resolvedSchemaId);
    }
  }, [weavoApp, loadWeaveById]);

  const setActiveWeave = useCallback(
    async (weaveId, schemaId, { updateHash = true } = {}) => {
      if (!weavoApp?.weaves?.[weaveId]) {
        console.warn(`[Weavo] Unknown weave id: "${weaveId}"`);
        return false;
      }

      const weave = await loadWeaveById(weaveId);
      const nextSchemaId =
        (schemaId && weave.schemas[schemaId] ? schemaId : null) ?? weave.default;

      if (updateHash && nextSchemaId) {
        setWeaveHash(weaveId, nextSchemaId);
      }

      return true;
    },
    [weavoApp, loadWeaveById]
  );

  useEffect(() => {
    syncFromHash().catch(() => {});
  }, [syncFromHash]);

  useEffect(() => {
    const onHashChange = () => {
      syncFromHash().catch(() => {});
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [syncFromHash]);

  const value = useMemo(
    () => ({
      weavoApp,
      activeWeave,
      loading,
      error,
      setActiveWeave,
      reloadWeave: syncFromHash,
    }),
    [weavoApp, activeWeave, loading, error, setActiveWeave, syncFromHash]
  );

  return <WeavoAppContext.Provider value={value}>{children}</WeavoAppContext.Provider>;
}

export function useWeavoApp() {
  const context = useContext(WeavoAppContext);

  if (!context) {
    throw new Error("[Weavo] useWeavoApp must be used within WeavoAppProvider");
  }

  return context;
}

export default WeavoAppContext;
