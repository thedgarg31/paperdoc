import { Router } from "express";
import mongoose from "mongoose";
import { ok } from "../../utils/response.js";
import { env } from "../../config/env.js";

export const healthRouter = Router();

healthRouter.get("/", (_req, res) => ok(res, { status: "ok", service: "api" }));

healthRouter.get("/ready", async (_req, res) => {
  const mongo = mongoose.connection.readyState === 1 ? "connected" : "disconnected";
  let ml = "unknown";
  try {
    const r = await fetch(`${env.mlServiceUrl}/health`);
    ml = r.ok ? "ok" : "down";
  } catch {
    ml = "down";
  }
  // ML is required for fuzzy/teacher/evolution; Mongo is optional persistence.
  const ready = ml === "ok";
  return ok(res, { mongo, ml, ready }, ready ? 200 : 503);
});

