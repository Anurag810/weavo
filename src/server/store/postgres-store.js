import { getPool } from "../db/client.js";
import { attachChildRef } from "./attach-child.js";

const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

function schemaFileForId(schemaId) {
  return `schemas/${schemaId}.schema.json`;
}

function filenameToSchemaId(filename) {
  const normalized = filename.replace(/^schemas\//, "").replace(/\.schema\.json$/, "");
  return normalized || null;
}

async function getDefaultWeavoAppId(client) {
  const { rows } = await client.query("SELECT id FROM weavo_apps ORDER BY id LIMIT 1");
  return rows[0]?.id ?? null;
}

function buildSchemaIndex(rows) {
  const schemas = {};

  for (const row of rows) {
    schemas[row.schema_id] = {
      title: row.title,
      file: schemaFileForId(row.schema_id),
      fixture: row.fixture === true,
      isChild: row.is_child === true,
      parent: row.parent_schema_id ?? undefined,
    };
  }

  return schemas;
}

function buildResolvedSchemas(rows) {
  const schemas = {};

  for (const row of rows) {
    schemas[row.schema_id] = {
      id: row.schema_id,
      title: row.title,
      file: schemaFileForId(row.schema_id),
      fixture: row.fixture === true,
      isChild: row.is_child === true,
      parent: row.parent_schema_id ?? null,
      schema: row.body,
    };
  }

  return schemas;
}

function resolveDefaultSchemaId(manifestDefault, schemas) {
  if (manifestDefault && schemas[manifestDefault] && !schemas[manifestDefault].isChild) {
    return manifestDefault;
  }

  return Object.keys(schemas).find((id) => !schemas[id].isChild) ?? null;
}

export async function getWeavoApp() {
  const pool = getPool();
  const client = await pool.connect();

  try {
    const { rows: apps } = await client.query(
      "SELECT id, name, default_weave_id FROM weavo_apps ORDER BY id LIMIT 1"
    );
    const app = apps[0];

    if (!app) {
      throw new Error("No WeavoApp found in database — run `weavo seed` first");
    }

    const { rows: weaves } = await client.query(
      "SELECT id, name FROM weaves WHERE weavo_app_id = $1 ORDER BY id",
      [app.id]
    );

    const weavesMap = {};
    for (const weave of weaves) {
      weavesMap[weave.id] = {
        title: weave.name,
        manifest: `weaves/${weave.id}.weave.json`,
      };
    }

    return {
      id: app.id,
      name: app.name,
      defaultWeave: app.default_weave_id,
      weaves: weavesMap,
    };
  } finally {
    client.release();
  }
}

export async function getAllWeaves() {
  const pool = getPool();
  const client = await pool.connect();

  try {
    const weavoAppId = await getDefaultWeavoAppId(client);
    if (!weavoAppId) {
      return [];
    }

    const { rows: weaveRows } = await client.query(
      "SELECT id, name, default_schema_id FROM weaves WHERE weavo_app_id = $1 ORDER BY id",
      [weavoAppId]
    );

    const manifests = [];

    for (const weave of weaveRows) {
      const { rows: schemaRows } = await client.query(
        `
          SELECT schema_id, title, fixture, is_child, parent_schema_id
          FROM schemas
          WHERE weavo_app_id = $1 AND weave_id = $2
          ORDER BY schema_id
        `,
        [weavoAppId, weave.id]
      );

      manifests.push({
        id: weave.id,
        name: weave.name,
        default: weave.default_schema_id,
        schemas: buildSchemaIndex(schemaRows),
      });
    }

    return manifests;
  } finally {
    client.release();
  }
}

export async function getWeaveById(weaveId) {
  const weaves = await getAllWeaves();
  return weaves.find((weave) => weave.id === weaveId) ?? null;
}

export async function getSchemaByFilename(filename) {
  const schemaId = filenameToSchemaId(filename);
  if (!schemaId) {
    throw new Error(`Invalid schema filename: "${filename}"`);
  }

  const pool = getPool();
  const client = await pool.connect();

  try {
    const { rows } = await client.query(
      `
        SELECT body
        FROM schemas
        WHERE schema_id = $1
        ORDER BY modified_on DESC
        LIMIT 1
      `,
      [schemaId]
    );

    if (!rows[0]) {
      throw new Error(`Schema file not found: "${filename}"`);
    }

    return rows[0].body;
  } finally {
    client.release();
  }
}

export async function getResolvedWeave(weaveId) {
  const pool = getPool();
  const client = await pool.connect();

  try {
    const weavoAppId = await getDefaultWeavoAppId(client);
    if (!weavoAppId) {
      return null;
    }

    const { rows: weaveRows } = await client.query(
      `
        SELECT id, name, default_schema_id
        FROM weaves
        WHERE weavo_app_id = $1 AND id = $2
      `,
      [weavoAppId, weaveId]
    );
    const weave = weaveRows[0];

    if (!weave) {
      return null;
    }

    const { rows: schemaRows } = await client.query(
      `
        SELECT schema_id, title, body, fixture, is_child, parent_schema_id
        FROM schemas
        WHERE weavo_app_id = $1 AND weave_id = $2
        ORDER BY schema_id
      `,
      [weavoAppId, weaveId]
    );

    const schemas = buildResolvedSchemas(schemaRows);
    const defaultId = resolveDefaultSchemaId(weave.default_schema_id, schemas);

    if (defaultId && !schemas[defaultId]) {
      throw new Error(`[Weavo] Default schema "${defaultId}" not found in weave "${weave.id}"`);
    }

    return {
      id: weave.id,
      name: weave.name ?? weave.id,
      default: defaultId,
      schemas,
    };
  } finally {
    client.release();
  }
}

function isValidSchemaShape(schema) {
  return schema !== null && typeof schema === "object" && !Array.isArray(schema) && typeof schema.type === "string";
}

export async function saveSchema(weaveId, { schemaId, title, schema, isChild = false, parent = null, modifiedBy = "system" }) {
  if (!SLUG_PATTERN.test(schemaId ?? "")) {
    throw new Error("schemaId must be lowercase letters, numbers, and dashes");
  }

  if (!isValidSchemaShape(schema)) {
    throw new Error("schema must be an object with a string type");
  }

  const pool = getPool();
  const client = await pool.connect();
  const parentId = isChild && parent ? parent : null;

  try {
    const weavoAppId = await getDefaultWeavoAppId(client);
    if (!weavoAppId) {
      throw new Error("No WeavoApp found in database — run `weavo seed` first");
    }

    const { rows: weaveRows } = await client.query(
      "SELECT id FROM weaves WHERE weavo_app_id = $1 AND id = $2",
      [weavoAppId, weaveId]
    );

    if (!weaveRows[0]) {
      throw new Error(`Weave "${weaveId}" not found`);
    }

    if (parentId) {
      if (parentId === schemaId) {
        throw new Error("A child schema cannot be its own parent");
      }
      const { rows: parentRows } = await client.query(
        `
          SELECT is_child
          FROM schemas
          WHERE weavo_app_id = $1 AND weave_id = $2 AND schema_id = $3
        `,
        [weavoAppId, weaveId, parentId]
      );
      if (!parentRows[0]) {
        throw new Error(`Parent schema "${parentId}" was not found in this weave`);
      }
      if (parentRows[0].is_child === true) {
        throw new Error(`Parent "${parentId}" is a child schema`);
      }
    }

    const schemaFile = schemaFileForId(schemaId);
    const schemaTitle = title || schemaId;

    await client.query("BEGIN");

    await client.query(
      `
        INSERT INTO schemas (
          schema_id,
          weave_id,
          weavo_app_id,
          title,
          body,
          is_child,
          parent_schema_id,
          owner,
          modified_by
        )
        VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $8)
        ON CONFLICT (weavo_app_id, weave_id, schema_id) DO UPDATE SET
          title = EXCLUDED.title,
          body = EXCLUDED.body,
          is_child = EXCLUDED.is_child,
          parent_schema_id = EXCLUDED.parent_schema_id,
          modified_on = now(),
          modified_by = EXCLUDED.modified_by
      `,
      [schemaId, weaveId, weavoAppId, schemaTitle, JSON.stringify(schema), isChild === true, parentId, modifiedBy]
    );

    if (parentId) {
      const { rows: parentBodyRows } = await client.query(
        `
          SELECT body
          FROM schemas
          WHERE weavo_app_id = $1 AND weave_id = $2 AND schema_id = $3
        `,
        [weavoAppId, weaveId, parentId]
      );
      const parentBody = parentBodyRows[0]?.body;
      if (parentBody && attachChildRef(parentBody, schemaId)) {
        await client.query(
          `
            UPDATE schemas
            SET body = $4::jsonb, modified_on = now(), modified_by = $5
            WHERE weavo_app_id = $1 AND weave_id = $2 AND schema_id = $3
          `,
          [weavoAppId, weaveId, parentId, JSON.stringify(parentBody), modifiedBy]
        );
      }
    }

    await client.query("COMMIT");

    return {
      schemaId,
      title: schemaTitle,
      file: schemaFile,
      isChild: isChild === true,
      parent: parentId,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
