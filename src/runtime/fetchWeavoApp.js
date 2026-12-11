const API_BASE = import.meta.env.VITE_API_URL ?? "";

function apiUrl(path) {
  return `${API_BASE}${path}`;
}

/**
 * Fetch the WeavoApp manifest (lists weaves in this deployment).
 * @returns {Promise<import('./hash-routing.js').WeavoAppManifest>}
 */
export async function fetchWeavoApp() {
  const response = await fetch(apiUrl("/api/weavo.app"));

  if (!response.ok) {
    throw new Error(`Failed to load WeavoApp (${response.status})`);
  }

  const body = await response.json();
  return body.data;
}
