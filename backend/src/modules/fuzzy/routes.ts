import { Router } from "express";
import { z } from "zod";
import { mlFetch } from "../../services/mlClient.js";
import { Rulebook } from "../../models/schemas.js";
import { fail, ok } from "../../utils/response.js";

export const fuzzyRouter = Router();

fuzzyRouter.get("/rulebooks", async (_req, res) => {
  ok(res, await Rulebook.find().sort({ createdAt: -1 }));
});

fuzzyRouter.post("/rulebooks", async (req, res) => {
  const doc = await Rulebook.create(req.body);
  ok(res, doc, 201);
});

fuzzyRouter.get("/rulebooks/:id", async (req, res) => {
  const doc = await Rulebook.findById(req.params.id);
  if (!doc) return fail(res, "Not found", 404);
  ok(res, doc);
});

fuzzyRouter.patch("/rulebooks/:id", async (req, res) => {
  const doc = await Rulebook.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!doc) return fail(res, "Not found", 404);
  ok(res, doc);
});

fuzzyRouter.delete("/rulebooks/:id", async (req, res) => {
  await Rulebook.findByIdAndDelete(req.params.id);
  ok(res, { deleted: true });
});

fuzzyRouter.post("/evaluate", async (req, res) => {
  ok(res, await mlFetch("/fuzzy/evaluate", { method: "POST", body: JSON.stringify(req.body) }));
});

fuzzyRouter.post("/validate", async (req, res) => {
  ok(res, await mlFetch("/fuzzy/validate", { method: "POST", body: JSON.stringify(req.body) }));
});

fuzzyRouter.get("/default-rulebook", async (_req, res) => {
  ok(res, await mlFetch("/fuzzy/default-rulebook"));
});
