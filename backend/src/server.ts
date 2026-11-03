import mongoose from "mongoose";
import { createApp } from "./app.js";
import { env } from "./config/env.js";

async function main() {
  try {
    await Promise.race([
      mongoose.connect(env.mongoUri),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("MongoDB connection timeout")), 8_000)
      ),
    ]);
    console.log("MongoDB connected");
  } catch (err) {
    // Fuzzy/ML proxy routes still work without Mongo; persistence endpoints will fail.
    console.warn("MongoDB unavailable — starting API without persistence:", (err as Error).message);
  }

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`PaperDoc API listening on ${env.port}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

