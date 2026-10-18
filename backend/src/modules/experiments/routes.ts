import { Router } from "express";
import { EvolutionRun, TeacherRun } from "../../models/schemas.js";
import { ok } from "../../utils/response.js";

export const experimentsRouter = Router();

experimentsRouter.get("/", async (_req, res) => {
  const teachers = await TeacherRun.find().sort({ createdAt: -1 }).limit(20);
  const evo = await EvolutionRun.find().sort({ createdAt: -1 }).limit(20);
  ok(res, { teacherRuns: teachers, evolutionRuns: evo });
});

experimentsRouter.get("/:id", async (req, res) => {
  const t = await TeacherRun.findOne({ runId: req.params.id });
  if (t) return ok(res, { type: "teacher", run: t });
  const e = await EvolutionRun.findOne({ runId: req.params.id });
  if (e) return ok(res, { type: "evolution", run: e });
  ok(res, null);
});
