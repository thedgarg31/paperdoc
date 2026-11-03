import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// BASE_PATH=/paperdoc-live/ for GitHub Pages; leave unset for Render root deploys
const base = process.env.BASE_PATH || "/";

export default defineConfig({
  base,
  plugins: [react()],
  server: { port: 5173 },
});

