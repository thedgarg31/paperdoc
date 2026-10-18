import { Router } from "express";
import { z } from "zod";
import { mlFetch } from "../../services/mlClient.js";
import { DatasetMeta } from "../../models/schemas.js";
import { fail, ok } from "../../utils/response.js";

export const datasetsRouter = Router();

datasetsRouter.get("/", async (_req, res) => {
  const items = await DatasetMeta.find().sort({ createdAt: -1 }).limit(50);
  ok(res, items);
});

const validateBody = z.object({ path: z.string().optional() });

datasetsRouter.post("/validate", async (req, res) => {
  const parsed = validateBody.safeParse(req.body);
  if (!parsed.success) return fail(res, "Invalid body", 400, parsed.error.flatten());
  const result = await mlFetch<Record<string, unknown>>("/datasets/validate", {
    method: "POST",
    body: JSON.stringify(parsed.data),
  });
  ok(res, result);
});

datasetsRouter.post("/prepare", async (req, res) => {
  const parsed = validateBody.extend({ seed: z.number().optional() }).safeParse(req.body);
  if (!parsed.success) return fail(res, "Invalid body", 400);
  const result = await mlFetch<{ splitDir: string; validation: unknown; seed: number }>(
    "/datasets/prepare",
    { method: "POST", body: JSON.stringify(parsed.data) }
  );
  const doc = await DatasetMeta.create({
    name: parsed.data.path ?? "default",
    path: parsed.data.path,
    splitDir: result.splitDir,
    validation: result.validation,
    seed: result.seed,
  });
  ok(res, { ...result, id: doc._id });
});

datasetsRouter.get("/:id/summary", async (req, res) => {
  const doc = await DatasetMeta.findById(req.params.id);
  if (!doc) return fail(res, "Not found", 404);
  ok(res, doc);
});
