import dotenv from "dotenv";

dotenv.config({ path: "../.env" });

// CORS: support comma-separated list of origins (e.g. local + Render frontend URL)
function parseCorsOrigins(raw: string): string | string[] {
  const origins = raw.split(",").map((s) => s.trim()).filter(Boolean);
  return origins.length === 1 ? origins[0] : origins;
}

export const env = {
  port: Number(process.env.PORT ?? 3001),
  mongoUri: process.env.MONGODB_URI ?? "mongodb://localhost:27017/paperdoc",
  mlServiceUrl: process.env.ML_SERVICE_URL ?? "http://localhost:8000",
  corsOrigin: parseCorsOrigins(process.env.CORS_ORIGIN ?? "http://localhost:5173"),
  artifactsDir: process.env.ARTIFACTS_DIR ?? "../artifacts",
};
