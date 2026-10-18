import { Router } from "express";
import { z } from "zod";
import { mlFetch } from "../../services/mlClient.js";
import { EvolutionRun } from "../../models/schemas.js";
import { fail, ok } from "../../utils/response.js";

export const evolutionRouter = Router();

const evoSchema = z.object({
  datasetPath: z.string().optional(),
  teacherArtifact: z.string().optional(),
  popSize: z.number().optional(),
  generations: z.number().optional(),
  crossoverProb: z.number().optional(),
  mutationProb: z.number().optional(),
  seed: z.number().optional(),
});

evolutionRouter.post("/runs", async (req, res) => {
  const parsed = evoSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, "Invalid body", 400);
  const result = await mlFetch<{
    runId: string;
    history: unknown;
    pareto: unknown;
    artifactPath: string;
  }>("/evolution/run", { method: "POST", body: JSON.stringify(parsed.data) });
  const doc = await EvolutionRun.create({
    runId: result.runId,
    config: parsed.data,
    pareto: result.pareto,
    history: result.history,
    artifactPath: result.artifactPath,
  });
  ok(res, { ...result, mongoId: doc._id });
});

evolutionRouter.get("/runs", async (_req, res) => {
  ok(res, await EvolutionRun.find().sort({ createdAt: -1 }));
});

evolutionRouter.get("/runs/:id", async (req, res) => {
  const run = await EvolutionRun.findOne({ runId: req.params.id });
  if (!run) return fail(res, "Not found", 404);
  ok(res, run);
});

evolutionRouter.get("/runs/:id/pareto", async (req, res) => {
  const run = await EvolutionRun.findOne({ runId: req.params.id });
  if (!run) return fail(res, "Not found", 404);
  ok(res, run.pareto);
});

evolutionRouter.get("/runs/:id/candidates/:candidateId", async (req, res) => {
  const run = await EvolutionRun.findOne({ runId: req.params.id });
  if (!run) return fail(res, "Not found", 404);
  const pareto = (run.pareto as Array<{ candidateId: string }>) ?? [];
  const c = pareto.find((p) => p.candidateId === req.params.candidateId);
  if (!c) return fail(res, "Candidate not found", 404);
  ok(res, c);
});
