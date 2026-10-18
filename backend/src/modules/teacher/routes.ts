import { Router } from "express";
import { z } from "zod";
import { mlFetch } from "../../services/mlClient.js";
import { TeacherRun } from "../../models/schemas.js";
import { fail, ok } from "../../utils/response.js";

export const teacherRouter = Router();

const trainSchema = z.object({
  datasetPath: z.string().optional(),
  hiddenSize: z.number().int().min(4).max(128).optional(),
  learningRate: z.number().positive().optional(),
  epochs: z.number().int().min(10).max(2000).optional(),
  seed: z.number().int().optional(),
});

teacherRouter.post("/train", async (req, res) => {
  const parsed = trainSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, "Invalid body", 400, parsed.error.flatten());
  const result = await mlFetch<{
    runId: string;
    artifactPath: string;
    history: unknown;
    testMetrics: unknown;
  }>("/teacher/train", { method: "POST", body: JSON.stringify(parsed.data) });
  const doc = await TeacherRun.create({
    runId: result.runId,
    config: parsed.data,
    artifactPath: result.artifactPath,
    testMetrics: result.testMetrics,
    history: result.history,
  });
  ok(res, { ...result, mongoId: doc._id });
});

teacherRouter.get("/runs", async (_req, res) => {
  const runs = await TeacherRun.find().sort({ createdAt: -1 }).limit(50);
  ok(res, runs);
});

teacherRouter.get("/runs/:id", async (req, res) => {
  const run = await TeacherRun.findOne({ runId: req.params.id });
  if (!run) return fail(res, "Not found", 404);
  ok(res, run);
});

teacherRouter.get("/runs/:id/metrics", async (req, res) => {
  const run = await TeacherRun.findOne({ runId: req.params.id });
  if (!run) return fail(res, "Not found", 404);
  ok(res, run.testMetrics);
});
