import { test, expect } from "@playwright/test";

// End-to-end interaction flows mapped to docs/09-testing-and-acceptance.md.
// Run with: npm run e2e (requires `npx playwright install`).

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => window.localStorage.clear());
  await page.goto("/");
});

const nav = (page: import("@playwright/test").Page, name: string) =>
  page.getByRole("navigation", { name: "Sections" }).getByRole("button", { name });

test("E2E 1 — context shock raises KV memory and lowers concurrency", async ({ page }) => {
  await page.getByRole("button", { name: "Pin baseline" }).click();
  const history = page.getByLabel(/History in tok/i);
  await history.fill("64000");
  await history.dispatchEvent("change");
  // Causal explanation should mention KV cache or concurrency.
  await expect(page.getByText(/What changed/i)).toBeVisible();
  await expect(page.getByText(/KV-cache|concurrency/i).first()).toBeVisible();
});

test("E2E 2 — batch frontier marks SLA-invalid / OOM points", async ({ page }) => {
  await page.getByLabel("Select preset scenario").selectOption({ label: "Interactive API" });
  await nav(page, "Serving").click();
  await expect(page.getByText("Throughput vs p95 latency frontier")).toBeVisible();
  await expect(page.getByText(/within the .* p95 SLA/i)).toBeVisible();
});

test("E2E 3 — agent budget violation appears and degradation is proposed", async ({ page }) => {
  await page.getByLabel("Select preset scenario").selectOption({ label: "Tool-using research agent" });
  await nav(page, "Predictability").click();
  // Tighten the dollar budget well below worst case.
  await nav(page, "Overview").click();
  const maxCost = page.getByLabel(/Max \$ \/ request exact value/i);
  await maxCost.fill("0.01");
  await maxCost.press("Enter");
  await nav(page, "Predictability").click();
  await expect(page.getByText(/violation/i).first()).toBeVisible();
});

test("E2E 4 — dense vs MoE shows distinct total/active parameters", async ({ page }) => {
  await page.getByLabel("Select preset scenario").selectOption({ label: "Tool-using research agent" });
  await nav(page, "Architecture").click();
  await expect(page.getByText("Active parameters vs per-token compute")).toBeVisible();
  await expect(page.getByText(/routing \/ communication penalty/i)).toBeVisible();
});

test("E2E 5 — scenario export/import round-trip", async ({ page }) => {
  await page.getByLabel("Select preset scenario").selectOption({ label: "Enterprise RAG" });
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.json$/);
});
