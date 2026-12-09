-- Weavo Phase 2: core persistence tables with audit columns.

CREATE TABLE IF NOT EXISTS schema_migrations (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  applied_on TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS weavo_apps (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  default_weave_id TEXT,
  created_on TIMESTAMPTZ NOT NULL DEFAULT now(),
  modified_on TIMESTAMPTZ NOT NULL DEFAULT now(),
  owner TEXT NOT NULL DEFAULT 'system',
  modified_by TEXT NOT NULL DEFAULT 'system'
);

CREATE TABLE IF NOT EXISTS weaves (
  id TEXT NOT NULL,
  weavo_app_id TEXT NOT NULL REFERENCES weavo_apps (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  default_schema_id TEXT,
  created_on TIMESTAMPTZ NOT NULL DEFAULT now(),
  modified_on TIMESTAMPTZ NOT NULL DEFAULT now(),
  owner TEXT NOT NULL DEFAULT 'system',
  modified_by TEXT NOT NULL DEFAULT 'system',
  PRIMARY KEY (weavo_app_id, id)
);

CREATE TABLE IF NOT EXISTS schemas (
  schema_id TEXT NOT NULL,
  weave_id TEXT NOT NULL,
  weavo_app_id TEXT NOT NULL,
  title TEXT NOT NULL,
  body JSONB NOT NULL,
  fixture BOOLEAN NOT NULL DEFAULT false,
  is_child BOOLEAN NOT NULL DEFAULT false,
  parent_schema_id TEXT,
  created_on TIMESTAMPTZ NOT NULL DEFAULT now(),
  modified_on TIMESTAMPTZ NOT NULL DEFAULT now(),
  owner TEXT NOT NULL DEFAULT 'system',
  modified_by TEXT NOT NULL DEFAULT 'system',
  PRIMARY KEY (weavo_app_id, weave_id, schema_id),
  FOREIGN KEY (weavo_app_id, weave_id) REFERENCES weaves (weavo_app_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_schemas_weave ON schemas (weavo_app_id, weave_id);

CREATE INDEX IF NOT EXISTS idx_schemas_parent
  ON schemas (weavo_app_id, weave_id, parent_schema_id)
  WHERE parent_schema_id IS NOT NULL;
