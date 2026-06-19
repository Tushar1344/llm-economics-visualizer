/// <reference types="vitest" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Project-repo base path for GitHub Pages (served from
  // https://<user>.github.io/llm-economics-visualizer/). Overridable via the
  // BASE_PATH env var for other hosts / local preview.
  base: process.env.BASE_PATH ?? "/llm-economics-visualizer/",
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks: {
          recharts: ["recharts"],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
  },
});
