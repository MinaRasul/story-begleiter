import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Static build for GitHub Pages: relative paths, no server.
export default defineConfig({
  root: __dirname,
  base: "./",
  plugins: [react()],
  build: { outDir: "dist", emptyOutDir: true },
});
