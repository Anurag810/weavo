import express from "express";
import cors from "cors";
import { loadEnvFile } from "./server/load-env.js";
import {
  getAllWeaves,
  getWeaveById,
  getResolvedWeave,
  getSchemaByFilename,
  getWeavoApp,
  saveSchema,
} from "./server/weave-store.js";
import { generateSchema, isLLMConfigured, WeavoAIError } from "./server/ai/llm-client.js";

loadEnvFile();

const WEAVO_AI_STATUS = {
  EMPTY_PROMPT: 400,
  NOT_CONFIGURED: 503,
  PROVIDER_ERROR: 502,
  EMPTY_RESPONSE: 502,
  INVALID_SCHEMA: 422,
};

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

app.get("/api/weavo.ping", (_req, res) => {
  res.status(200).send({ message: "pong" });
});

app.get("/api/weavo.app", async (_req, res) => {
  try {
    const weavoApp = await getWeavoApp();
    res.status(200).send({ message: "WeavoApp fetched successfully", data: weavoApp });
  } catch (error) {
    res.status(500).send({ message: "Error fetching WeavoApp", error: error.message });
  }
});

app.get("/api/weavo.get-all-weaves", async (_req, res) => {
  try {
    const weaves = await getAllWeaves();
    res.status(200).send({ message: "Weaves fetched successfully", data: weaves });
  } catch (error) {
    res.status(500).send({ message: "Error fetching weaves", error: error.message });
  }
});

/** Weave manifest only (no schema trees). */
app.get("/api/weavo.weave/:weaveId", async (req, res) => {
  try {
    const weave = await getWeaveById(req.params.weaveId);

    if (!weave) {
      return res.status(404).send({ message: "Weave not found" });
    }

    res.status(200).send({ message: "Weave fetched successfully", data: weave });
  } catch (error) {
    res.status(500).send({ message: "Error fetching weave", error: error.message });
  }
});

/** Full weave with all schema trees — primary endpoint for the frontend. */
app.get("/api/weavo.weave/:weaveId/resolved", async (req, res) => {
  try {
    const weave = await getResolvedWeave(req.params.weaveId);

    if (!weave) {
      return res.status(404).send({ message: "Weave not found" });
    }

    res.status(200).send({ message: "Weave resolved successfully", data: weave });
  } catch (error) {
    res.status(500).send({ message: "Error resolving weave", error: error.message });
  }
});

/** Create or overwrite a schema in a weave (Playground save). */
app.post("/api/weavo.weave/:weaveId/schema", async (req, res) => {
  try {
    const { schemaId, title, schema, isChild, parent } = req.body ?? {};

    const manifest = await getWeaveById(req.params.weaveId);
    if (!manifest) {
      return res.status(404).send({ message: "Weave not found" });
    }

    const data = await saveSchema(req.params.weaveId, {
      schemaId,
      title,
      schema,
      isChild: isChild === true,
      parent: parent || null,
    });
    res.status(200).send({ message: "Schema saved successfully", data });
  } catch (error) {
    res.status(400).send({ message: error.message });
  }
});

/** Single schema tree by weave + schema id. */
app.get("/api/weavo.weave/:weaveId/schema/:schemaId", async (req, res) => {
  try {
    const { weaveId, schemaId } = req.params;
    const manifest = await getWeaveById(weaveId);

    if (!manifest) {
      return res.status(404).send({ message: "Weave not found" });
    }

    const schemaEntry = manifest.schemas[schemaId];

    if (!schemaEntry) {
      return res.status(404).send({ message: "Schema not found" });
    }

    const schema = await getSchemaByFilename(schemaEntry.file);

    res.status(200).send({
      message: "Schema fetched successfully",
      data: schema,
    });
  } catch (error) {
    res.status(500).send({ message: "Error fetching schema", error: error.message });
  }
});

/** Whether WeavoAI is configured. Does not expose the key or the endpoint. */
app.get("/api/weavo.ai/status", (_req, res) => {
  res.status(200).send({ message: "WeavoAI status", data: { configured: isLLMConfigured() } });
});

/**
 * WeavoAI: prompt -> validated Weavo schema draft.
 * Nothing is written to disk here. The client loads the draft, and the user
 * presses Save to persist it through the schema save endpoint.
 */
app.post("/api/weavo.ai/generate", async (req, res) => {
  const { prompt, currentSchema, mode = "generate", bypassCache = false } = req.body ?? {};

  if (mode !== "generate" && mode !== "refine") {
    return res.status(400).send({ code: "INVALID_MODE", message: 'mode must be "generate" or "refine"' });
  }

  if (mode === "refine" && (currentSchema === null || typeof currentSchema !== "object" || Array.isArray(currentSchema))) {
    return res.status(400).send({ code: "MISSING_CANVAS", message: "refine mode requires currentSchema" });
  }

  try {
    const result = await generateSchema({
      prompt,
      currentSchema: mode === "refine" ? currentSchema : null,
      mode,
      bypassCache: bypassCache === true,
    });

    res.status(200).send({ message: "Draft generated", data: result });
  } catch (error) {
    if (error instanceof WeavoAIError) {
      // Provider details (status, body) stay in the server log, not in the response.
      console.error(`[WeavoAI] ${error.code}`, error.details ?? "");
      const status = WEAVO_AI_STATUS[error.code] ?? 500;
      const payload = { code: error.code, message: error.message };
      if (error.code === "INVALID_SCHEMA") payload.errors = error.details?.errors ?? [];
      return res.status(status).send(payload);
    }

    console.error("[WeavoAI] unexpected error", error);
    res.status(500).send({ code: "INTERNAL", message: "WeavoAI failed unexpectedly." });
  }
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
