export const BASIC_TOKEN_GROUPS = [
  {
    label: "Brand",
    keys: ["--color-primary"],
  },
  {
    label: "Surfaces",
    keys: ["--color-bg", "--color-bg-elevated", "--color-bg-muted"],
  },
  {
    label: "Text",
    keys: ["--color-text", "--color-text-secondary", "--color-text-muted"],
  },
  {
    label: "Borders",
    keys: ["--border-light", "--border-medium"],
  },
  {
    label: "Feedback",
    keys: ["--color-success", "--color-warning", "--color-danger"],
  },
];

/** Flat list of basic-mode token keys. */
export const BASIC_TOKEN_KEYS = BASIC_TOKEN_GROUPS.flatMap((g) => g.keys);

export function labelForToken(key) {
  return key.replace(/^--/, "").replace(/-/g, " ");
}

export function createEmptyDraft(overrides = {}) {
  return {
    id: "",
    name: "",
    extends: "light",
    version: 1,
    tokens: {},
    ...overrides,
  };
}

export function themeToDraft(theme) {
  if (!theme) return createEmptyDraft();
  return {
    id: theme.id ?? "",
    name: theme.name ?? "",
    extends: theme.extends === "dark" ? "dark" : "light",
    version: theme.version ?? 1,
    tokens: { ...(theme.tokens ?? {}) },
  };
}

export function downloadThemeJson(theme) {
  const blob = new Blob([JSON.stringify(theme, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${theme.id || "theme"}.theme.json`;
  a.click();
  URL.revokeObjectURL(url);
}
