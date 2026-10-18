import dotenv from "dotenv";

dotenv.config({ path: "../.env" });

export const env = {
  port: Number(process.env.PORT ?? 3001),
  mongoUri: process.env.MONGODB_URI ?? "mongodb://localhost:27017/paperdoc",
  mlServiceUrl: process.env.ML_SERVICE_URL ?? "http://localhost:8000",
  corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
  artifactsDir: process.env.ARTIFACTS_DIR ?? "../artifacts",
};
