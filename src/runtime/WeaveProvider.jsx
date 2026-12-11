import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getSchemaIdFromHash, parseHashRoute, setWeaveHash } from "./hash-routing.js";
import { isChildSchema, getDefaultRoutableSchemaId } from "./types.js";

const WeaveContext = createContext(null);

export function WeaveProvider({ weave, weavoApp = null, children }) {
  const [activeSchemaId, setActiveSchemaIdState] = useState(() => {
    return getSchemaIdFromHash(weave, weavoApp) ?? getDefaultRoutableSchemaId(weave);
  });

  const [modal, setModal] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userDetails, setUserDetails] = useState({});

  const setActiveSchema = useCallback(
    (schemaId, { updateHash = true } = {}) => {
      let entry = weave.schemas[schemaId];
      if (!entry) {
        console.warn(`[Weavo] Unknown schema id: "${schemaId}"`);
        return false;
      }

      let targetId = schemaId;
      if (isChildSchema(entry)) {
        console.warn(
          `[Weavo] "${schemaId}" is a child schema; navigating to parent "${entry.parent}"`
        );
        targetId = entry.parent;
        entry = targetId ? weave.schemas[targetId] : null;
        if (!entry || isChildSchema(entry)) {
          return false;
        }
      }

      setActiveSchemaIdState(targetId);

      if (updateHash) {
        setWeaveHash(weave.id, targetId);
      }

      return true;
    },
    [weave]
  );

  const login = useCallback((payload = {}) => {
    const username = payload.username?.trim();
    const password = payload.password;

    if (!username || !password) {
      window.alert("Please enter username and password.");
      return false;
    }

    if (username !== "admin" || password !== "admin") {
      window.alert("Invalid username or password.");
      return false;
    }

    setIsLoggedIn(true);
    setUserDetails({ userID: username });
    setModal(null);
    return true;
  }, []);

  const logout = useCallback(() => {
    setIsLoggedIn(false);
    setUserDetails({});
  }, []);

  const showModal = useCallback((header, body, footer) => {
    setModal({ header, body, footer });
  }, []);

  const closeModal = useCallback(() => {
    setModal(null);
  }, []);

  useEffect(() => {
    const syncFromHash = () => {
      const route = parseHashRoute(window.location.hash, weavoApp);

      if (route.type !== "weave" || route.weaveId !== weave.id) {
        return;
      }

      const id = getSchemaIdFromHash(weave, weavoApp);
      if (id) {
        setActiveSchemaIdState(id);
      }
    };

    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, [weave, weavoApp]);

  useEffect(() => {
    const id = getSchemaIdFromHash(weave, weavoApp) ?? getDefaultRoutableSchemaId(weave);
    if (id) {
      setActiveSchemaIdState(id);
    }

    const route = parseHashRoute(window.location.hash, weavoApp);
    if (route.type === "weave" && route.weaveId === weave.id && id) {
      setWeaveHash(weave.id, id);
    }
  }, [weave, weavoApp]);

  useEffect(() => {
    setModal(null);
  }, [activeSchemaId]);

  const value = useMemo(() => {
    const activeSchema = weave.schemas[activeSchemaId];

    return {
      weave,
      activeSchemaId,
      activeSchema,
      schemaIds: Object.keys(weave.schemas),
      setActiveSchema,
      showModal,
      closeModal,
      modal,
      isLoggedIn,
      userDetails,
      login,
      logout,
    };
  }, [weave, activeSchemaId, setActiveSchema, showModal, closeModal, modal, isLoggedIn, userDetails, login, logout]);

  return <WeaveContext.Provider value={value}>{children}</WeaveContext.Provider>;
}

export function useWeave() {
  const context = useContext(WeaveContext);

  if (!context) {
    throw new Error("[Weavo] useWeave must be used within a WeaveProvider");
  }

  return context;
}

export default WeaveContext;
