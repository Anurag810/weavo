import { readFile, writeFile } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Monorepo app root: boot config, weave manifests, and page schemas. */
export const APP_DIR = path.join(__dirname, "../app");

const WEAVO_APP_FILE = "weavo.app.json";

const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

/** @deprecated Use APP_DIR */
export const SCHEMAS_DIR = APP_DIR;

let cachedWeavoApp = null;
let cachedWeaves = null;

async function readJson(relativePath) {
  const filePath = path.join(APP_DIR, relativePath);
  const raw = await readFile(filePath, "utf-8");
  return JSON.parse(raw);
}

async function writeJson(relativePath, data) {
  const filePath = path.join(APP_DIR, relativePath);
  await writeFile(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf-8");
}

function normalizeSchemaPath(filename) {
  if (!filename) return null;
  if (filename.startsWith("schemas/")) return filename;
  return `schemas/${filename}`;
}

export async function getWeavoApp() {
  if (!cachedWeavoApp) {
    cachedWeavoApp = await readJson(WEAVO_APP_FILE);
  }
  return cachedWeavoApp;
}

function invalidateCache() {
  cachedWeavoApp = null;
  cachedWeaves = null;
}

/** Find the manifest filename for a weave id via weavo.app.json. */
async function getManifestFile(weaveId) {
  const weavoApp = await getWeavoApp();
  const entry = weavoApp.weaves?.[weaveId];

  if (!entry?.manifest) {
    return null;
  }

  const manifest = await readJson(entry.manifest);
  return { file: entry.manifest, manifest };
}

async function loadManifests() {
  if (cachedWeaves) {
    return cachedWeaves;
  }

  const weavoApp = await getWeavoApp();
  const manifests = await Promise.all(
    Object.values(weavoApp.weaves ?? {}).map((entry) => readJson(entry.manifest))
  );

  cachedWeaves = manifests;
  return cachedWeaves;
}

export async function getAllWeaves() {
  return loadManifests();
}

export async function getWeaveById(weaveId) {
  const weaves = await loadManifests();
  return weaves.find((weave) => weave.id === weaveId) ?? null;
}

export async function getSchemaByFilename(filename) {
  return readJson(normalizeSchemaPath(filename));
}

/**
 * Load manifest + all schema trees for a weave (API-ready resolved shape).
 */
export async function getResolvedWeave(weaveId) {
  const manifest = await getWeaveById(weaveId);

  if (!manifest) {
    return null;
  }

  const schemas = {};

  for (const [id, entry] of Object.entries(manifest.schemas ?? {})) {
    schemas[id] = {
      id,
      title: entry.title ?? id,
      file: entry.file,
      fixture: entry.fixture === true,
      isChild: entry.isChild === true,
      parent: entry.parent ?? null,
      schema: await getSchemaByFilename(entry.file),
    };
  }

  const defaultId =
    manifest.default && schemas[manifest.default] && !schemas[manifest.default].isChild
      ? manifest.default
      : Object.keys(schemas).find((id) => !schemas[id].isChild) ?? null;

  if (defaultId && !schemas[defaultId]) {
    throw new Error(`[Weavo] Default schema "${defaultId}" not found in weave "${manifest.id}"`);
  }

  return {
    id: manifest.id,
    name: manifest.name ?? manifest.id,
    default: defaultId,
    schemas,
  };
}

/** Minimal structural check (the rich validator lives client-side with JSX). */
function isValidSchemaShape(schema) {
  return schema !== null && typeof schema === "object" && !Array.isArray(schema) && typeof schema.type === "string";
}

/**
 * Create or overwrite a schema in a weave: write `schemas/{schemaId}.schema.json`
 * and register it in the weave manifest. Returns the saved entry.
 */
export async function saveSchema(weaveId, { schemaId, title, schema }) {
  if (!SLUG_PATTERN.test(schemaId ?? "")) {
    throw new Error("schemaId must be lowercase letters, numbers, and dashes");
  }

  if (!isValidSchemaShape(schema)) {
    throw new Error("schema must be an object with a string type");
  }

  const found = await getManifestFile(weaveId);
  if (!found) {
    throw new Error(`Weave "${weaveId}" not found`);
  }

  const { file: manifestFile, manifest } = found;
  const schemaFile = `schemas/${schemaId}.schema.json`;

  await writeJson(schemaFile, schema);

  manifest.schemas = manifest.schemas ?? {};
  manifest.schemas[schemaId] = {
    title: title || schemaId,
    file: schemaFile,
  };

  await writeJson(manifestFile, manifest);
  invalidateCache();

  return { schemaId, title: manifest.schemas[schemaId].title, file: schemaFile };
}
