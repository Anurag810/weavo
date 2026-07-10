export const THEME_STORAGE_KEY = "weavo.theme";
export const CUSTOM_THEMES_STORAGE_KEY = "weavo.customThemes";

export const BUILTIN_THEMES = {
  light: {
    id: "light",
    name: "Light",
    type: "builtin",
    extends: "light",
  },
  dark: {
    id: "dark",
    name: "Dark",
    type: "builtin",
    extends: "dark",
  },
};

/** @type {Map<string, object>} Custom JSON themes */
const customThemes = new Map();

export function getBuiltinThemes() {
  return Object.values(BUILTIN_THEMES);
}

export function getTheme(themeId) {
  if (BUILTIN_THEMES[themeId]) {
    return BUILTIN_THEMES[themeId];
  }
  return customThemes.get(themeId) ?? null;
}

export function isKnownTheme(themeId) {
  return Boolean(getTheme(themeId));
}

/** Base SCSS theme (`light` | `dark`) used for data-theme. */
export function getThemeBase(theme) {
  if (!theme) return "light";
  if (theme.type === "builtin") return theme.id;
  return theme.extends === "dark" ? "dark" : "light";
}

/**
 * Register a custom theme in memory.
 * @param {object} theme - { id, name, extends?, tokens?, version? }
 */
export function registerTheme(theme) {
  if (!theme?.id) {
    throw new Error("[Weavo] Theme must have an id");
  }
  if (BUILTIN_THEMES[theme.id]) {
    throw new Error(`[Weavo] Cannot override built-in theme "${theme.id}"`);
  }

  const entry = {
    ...theme,
    type: "custom",
    extends: theme.extends === "dark" ? "dark" : "light",
    tokens: theme.tokens ?? {},
  };

  customThemes.set(theme.id, entry);
  return entry;
}

export function unregisterTheme(themeId) {
  if (BUILTIN_THEMES[themeId]) return false;
  return customThemes.delete(themeId);
}

export function getCustomThemes() {
  return [...customThemes.values()];
}

export function getAllThemes() {
  return [...getBuiltinThemes(), ...getCustomThemes()];
}

/** Restore custom themes from localStorage (call once on app boot). */
export function loadCustomThemesFromStorage() {
  try {
    const raw = localStorage.getItem(CUSTOM_THEMES_STORAGE_KEY);
    if (!raw) return [];

    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];

    for (const theme of list) {
      if (theme?.id && !BUILTIN_THEMES[theme.id]) {
        registerTheme(theme);
      }
    }
    return list;
  } catch {
    return [];
  }
}

/** Persist all custom themes to localStorage. */
export function persistCustomThemesToStorage() {
  try {
    const payload = getCustomThemes().map(({ id, name, extends: base, tokens, version }) => ({
      id,
      name,
      extends: base,
      tokens: tokens ?? {},
      version: version ?? 1,
    }));
    localStorage.setItem(CUSTOM_THEMES_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    /* ignore */
  }
}
