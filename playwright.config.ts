import { defineConfig } from "@playwright/test";

// End-to-end interaction tests. Run with: npm run e2e
// Requires `npx playwright install` for browser binaries.
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  webServer: {
    command: "npm run dev",
    url: "http://localhost:5173",
    reuseExistingServer: true,
  },
  use: { baseURL: "http://localhost:5173" },
});
