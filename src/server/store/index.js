import * as fileStore from "./file-store.js";
import * as postgresStore from "./postgres-store.js";
import { isDatabaseConfigured } from "../db/client.js";

const MODE = (process.env.WEAVO_STORE ?? "file").toLowerCase();

function assertPostgresMode() {
  if (!isDatabaseConfigured()) {
    throw new Error("WEAVO_STORE requires DATABASE_URL to be set");
  }
}

function reader() {
  if (MODE === "postgres" || MODE === "dual") {
    assertPostgresMode();
    return postgresStore;
  }

  return fileStore;
}

export const APP_DIR = fileStore.APP_DIR;
export const SCHEMAS_DIR = fileStore.SCHEMAS_DIR;

export async function getWeavoApp() {
  return reader().getWeavoApp();
}

export async function getAllWeaves() {
  return reader().getAllWeaves();
}

export async function getWeaveById(weaveId) {
  return reader().getWeaveById(weaveId);
}

export async function getSchemaByFilename(filename) {
  return reader().getSchemaByFilename(filename);
}

export async function getResolvedWeave(weaveId) {
  return reader().getResolvedWeave(weaveId);
}

export async function saveSchema(weaveId, payload) {
  if (MODE === "dual") {
    assertPostgresMode();
    const [fileResult] = await Promise.all([
      fileStore.saveSchema(weaveId, payload),
      postgresStore.saveSchema(weaveId, payload),
    ]);
    return fileResult;
  }

  if (MODE === "postgres") {
    assertPostgresMode();
    return postgresStore.saveSchema(weaveId, payload);
  }

  return fileStore.saveSchema(weaveId, payload);
}

export function getStoreMode() {
  return MODE;
}
