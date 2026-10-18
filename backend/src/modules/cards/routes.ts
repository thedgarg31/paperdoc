import { Router } from "express";
import { env } from "../../config/env.js";
import { ok } from "../../utils/response.js";

export const cardsRouter = Router();

cardsRouter.post("/preview", async (req, res) => {
  const r = await fetch(`${env.mlServiceUrl}/cards/export`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...req.body, preview: true }),
  });
  const buf = Buffer.from(await r.arrayBuffer());
  res.setHeader("Content-Type", "application/pdf");
  res.send(buf);
});

cardsRouter.post("/export", async (req, res) => {
  const r = await fetch(`${env.mlServiceUrl}/cards/export`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  });
  const buf = Buffer.from(await r.arrayBuffer());
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", 'attachment; filename="paperdoc-card.pdf"');
  res.send(buf);
});

cardsRouter.get("/:id/download", (_req, res) => {
  ok(res, { message: "Use POST /cards/export with rulebook payload" });
});
