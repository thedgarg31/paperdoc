import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env.js";
import { requestId } from "./middleware/requestId.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { healthRouter } from "./modules/health/routes.js";
import { datasetsRouter } from "./modules/datasets/routes.js";
import { teacherRouter } from "./modules/teacher/routes.js";
import { fuzzyRouter } from "./modules/fuzzy/routes.js";
import { evolutionRouter } from "./modules/evolution/routes.js";
import { analysisRouter } from "./modules/analysis/routes.js";
import { cardsRouter } from "./modules/cards/routes.js";
import { experimentsRouter } from "./modules/experiments/routes.js";
import { openApiSpec } from "./docs/openapi.js";

export function createApp() {
  const app = express();
  app.use(requestId);
  app.use(cors({ origin: env.corsOrigin }));
  app.use(express.json({ limit: "2mb" }));
  app.use(
    rateLimit({
      windowMs: 60_000,
      max: 120,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  const api = express.Router();
  api.use("/health", healthRouter);
  api.use("/datasets", datasetsRouter);
  api.use("/teacher", teacherRouter);
  api.use("/fuzzy", fuzzyRouter);
  api.use("/evolution", evolutionRouter);
  api.use("/analysis", analysisRouter);
  api.use("/cards", cardsRouter);
  api.use("/experiments", experimentsRouter);
  api.get("/docs", (_req, res) => res.json(openApiSpec));

  app.get("/", (_req, res) => {
    res.json({
      service: "paperdoc-api",
      status: "ok",
      message: "PaperDoc API is running. Use the frontend app, not this root URL.",
      frontend: "https://paperdoc-mh.onrender.com",
      health: "/api/v1/health",
      ready: "/api/v1/health/ready",
      docs: "/api/v1/docs/ui",
      fuzzyRulebook: "/api/v1/fuzzy/default-rulebook",
    });
  });

  app.use("/api/v1", api);
  app.use("/api/v1/docs/ui", swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.use(errorHandler);
  return app;
}

