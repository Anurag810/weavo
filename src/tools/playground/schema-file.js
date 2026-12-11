const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

/** Download filename for a playground schema export. */
export function schemaDownloadName(schemaId) {
  const id = String(schemaId ?? "").trim().toLowerCase();
  const base = SLUG_PATTERN.test(id) ? id : "schema";
  return `${base}.schema.json`;
}

/** Pretty JSON used for both export and round-trip checks. */
export function schemaToJson(schema) {
  return `${JSON.stringify(schema, null, 2)}\n`;
}

/** Schema id implied by `landing.schema.json` or `landing.json`. Empty when the name is not a slug. */
export function schemaIdFromFilename(filename) {
  const base = String(filename ?? "")
    .split(/[/\\]/)
    .pop()
    .replace(/\.schema\.json$/i, "")
    .replace(/\.json$/i, "")
    .trim()
    .toLowerCase();
  return SLUG_PATTERN.test(base) ? base : "";
}

/** Parse an imported schema file. Throws a short Error when the text is not a schema object. */
export function parseSchemaFile(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("File is not valid JSON");
  }

  if (!data || typeof data !== "object" || Array.isArray(data) || typeof data.type !== "string") {
    throw new Error("Schema file must be an object with a string type");
  }

  return data;
}

/** Trigger a browser download of the current schema tree. Returns the filename. */
export function downloadSchemaFile(schema, schemaId) {
  const name = schemaDownloadName(schemaId);
  const blob = new Blob([schemaToJson(schema)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return name;
}
