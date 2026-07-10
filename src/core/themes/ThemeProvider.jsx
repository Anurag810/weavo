import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { applyTheme, applyThemeDraft, initTheme } from "./apply-theme.js";
import {
  getAllThemes,
  getTheme,
  getThemeBase,
  isKnownTheme,
  loadCustomThemesFromStorage,
  persistCustomThemesToStorage,
  registerTheme,
  unregisterTheme,
} from "./theme-registry.js";

const ThemeContext = createContext(null);

export function ThemeProvider({ defaultTheme = "light", children }) {
  const [themeId, setThemeIdState] = useState(() => {
    loadCustomThemesFromStorage();
    return initTheme(defaultTheme);
  });
  const [themesVersion, setThemesVersion] = useState(0);

  const refreshThemes = useCallback(() => {
    setThemesVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    loadCustomThemesFromStorage();
    refreshThemes();
  }, [refreshThemes]);

  const setTheme = useCallback((nextThemeId, options = {}) => {
    if (!isKnownTheme(nextThemeId)) {
      console.warn(`[Weavo] Unknown theme: "${nextThemeId}"`);
      return false;
    }

    const { persist = true, customTokens = null } = options;
    applyTheme(nextThemeId, { persist, customTokens });
    setThemeIdState(nextThemeId);
    return true;
  }, []);

  const previewThemeDraft = useCallback((draft) => {
    applyThemeDraft({
      extends: draft?.extends ?? "light",
      tokens: draft?.tokens ?? {},
    });
  }, []);

  const saveTheme = useCallback(
    (theme) => {
      const entry = registerTheme(theme);
      persistCustomThemesToStorage();
      refreshThemes();
      applyTheme(entry.id, { persist: true });
      setThemeIdState(entry.id);
      return entry;
    },
    [refreshThemes]
  );

  const deleteTheme = useCallback(
    (id) => {
      if (!unregisterTheme(id)) return false;
      persistCustomThemesToStorage();
      refreshThemes();

      if (themeId === id) {
        setTheme("light");
      }
      return true;
    },
    [refreshThemes, setTheme, themeId]
  );

  const activeTheme = getTheme(themeId);

  const value = useMemo(
    () => ({
      themeId,
      setTheme,
      saveTheme,
      deleteTheme,
      previewThemeDraft,
      themes: getAllThemes(),
      activeTheme,
      isDark: getThemeBase(activeTheme) === "dark",
    }),
    [themeId, setTheme, saveTheme, deleteTheme, previewThemeDraft, themesVersion, activeTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("[Weavo] useTheme must be used within a ThemeProvider");
  }

  return context;
}

export default ThemeContext;
