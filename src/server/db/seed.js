import { readFile } from "fs/promises";
import path from "path";
import { closePool, getPool } from "./client.js";
import { APP_DIR } from "../store/file-store.js";

const PLACEHOLDER_USER = "system";

async function readJson(relativePath) {
  const filePath = path.join(APP_DIR, relativePath);
  const raw = await readFile(filePath, "utf-8");
  return JSON.parse(raw);
}

function schemaFileForId(schemaId) {
  return `schemas/${schemaId}.schema.json`;
}

async function upsertWeavoApp(client, weavoApp) {
  await client.query(
    `
      INSERT INTO weavo_apps (id, name, default_weave_id, owner, modified_by)
      VALUES ($1, $2, $3, $4, $4)
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        default_weave_id = EXCLUDED.default_weave_id,
        modified_on = now(),
        modified_by = EXCLUDED.modified_by
    `,
    [weavoApp.id, weavoApp.name, weavoApp.defaultWeave ?? null, PLACEHOLDER_USER]
  );
}

async function upsertWeave(client, weavoAppId, manifest) {
  await client.query(
    `
      INSERT INTO weaves (id, weavo_app_id, name, default_schema_id, owner, modified_by)
      VALUES ($1, $2, $3, $4, $5, $5)
      ON CONFLICT (weavo_app_id, id) DO UPDATE SET
        name = EXCLUDED.name,
        default_schema_id = EXCLUDED.default_schema_id,
        modified_on = now(),
        modified_by = EXCLUDED.modified_by
    `,
    [manifest.id, weavoAppId, manifest.name ?? manifest.id, manifest.default ?? null, PLACEHOLDER_USER]
  );
}

async function upsertSchema(client, weavoAppId, weaveId, schemaId, entry, body) {
  await client.query(
    `
      INSERT INTO schemas (
        schema_id,
        weave_id,
        weavo_app_id,
        title,
        body,
        fixture,
        is_child,
        parent_schema_id,
        owner,
        modified_by
      )
      VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9, $9)
      ON CONFLICT (weavo_app_id, weave_id, schema_id) DO UPDATE SET
        title = EXCLUDED.title,
        body = EXCLUDED.body,
        fixture = EXCLUDED.fixture,
        is_child = EXCLUDED.is_child,
        parent_schema_id = EXCLUDED.parent_schema_id,
        modified_on = now(),
        modified_by = EXCLUDED.modified_by
    `,
    [
      schemaId,
      weaveId,
      weavoAppId,
      entry.title ?? schemaId,
      JSON.stringify(body),
      entry.fixture === true,
      entry.isChild === true,
      entry.parent ?? null,
      PLACEHOLDER_USER,
    ]
  );
}

export async function seedFromAppDir() {
  const pool = getPool();
  const client = await pool.connect();
  const weavoApp = await readJson("weavo.app.json");

  let weaveCount = 0;
  let schemaCount = 0;

  try {
    await client.query("BEGIN");

    await upsertWeavoApp(client, weavoApp);

    for (const entry of Object.values(weavoApp.weaves ?? {})) {
      const manifest = await readJson(entry.manifest);
      await upsertWeave(client, weavoApp.id, manifest);
      weaveCount += 1;

      for (const [schemaId, schemaEntry] of Object.entries(manifest.schemas ?? {})) {
        const body = await readJson(schemaEntry.file ?? schemaFileForId(schemaId));
        await upsertSchema(client, weavoApp.id, manifest.id, schemaId, schemaEntry, body);
        schemaCount += 1;
      }
    }

    await client.query("COMMIT");
    console.log(`✅ Seeded app "${weavoApp.id}" — ${weaveCount} weave(s), ${schemaCount} schema(s)`);

    return { weavoAppId: weavoApp.id, weaveCount, schemaCount };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await closePool();
  }
}
