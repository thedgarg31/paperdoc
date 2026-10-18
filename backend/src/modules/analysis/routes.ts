import { Router } from "express";
import { mlFetch } from "../../services/mlClient.js";
import { ok } from "../../utils/response.js";

export const analysisRouter = Router();

analysisRouter.post("/disagreements", async (req, res) => {
  ok(res, await mlFetch("/analysis/disagreements", { method: "POST", body: JSON.stringify(req.body) }));
});

analysisRouter.post("/robustness", async (req, res) => {
  ok(res, await mlFetch("/analysis/robustness", { method: "POST", body: JSON.stringify(req.body) }));
});
