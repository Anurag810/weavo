import { readdir, readFile } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { closePool, getPool } from "./client.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = path.join(__dirname, "migrations");

async function listMigrationFiles() {
  const files = await readdir(MIGRATIONS_DIR);
  return files.filter((file) => file.endsWith(".sql")).sort();
}

async function ensureMigrationsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      applied_on TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
}

async function getAppliedMigrationNames(client) {
  const { rows } = await client.query("SELECT name FROM schema_migrations ORDER BY name");
  return new Set(rows.map((row) => row.name));
}

export async function migrateStatus() {
  const pool = getPool();
  const client = await pool.connect();

  try {
    await ensureMigrationsTable(client);
    const files = await listMigrationFiles();
    const applied = await getAppliedMigrationNames(client);

    return files.map((file) => ({
      name: file,
      applied: applied.has(file),
    }));
  } finally {
    client.release();
  }
}

export async function migrateUp() {
  const pool = getPool();
  const client = await pool.connect();
  const files = await listMigrationFiles();

  try {
    await ensureMigrationsTable(client);
    const applied = await getAppliedMigrationNames(client);
    let count = 0;

    for (const file of files) {
      if (applied.has(file)) {
        continue;
      }

      const sql = await readFile(path.join(MIGRATIONS_DIR, file), "utf-8");

      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
        await client.query("COMMIT");
        console.log(`✅ Applied ${file}`);
        count += 1;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }

    if (count === 0) {
      console.log("✅ Database is up to date");
    }

    return count;
  } finally {
    client.release();
    await closePool();
  }
}
