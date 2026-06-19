# DECISIONS.md

Implementation decisions, deviations from the architect pack, and the rationale
behind them. The pack (`docs/`, `spec-reference/`) was treated as a contract;
where implementation evidence suggested a better choice, it is recorded here.

## Stack and architecture

- **React 18 + TypeScript + Vite**, exactly as recommended.
- **Recharts** for line/bar/scatter/area/composed charts; the **KV-cache
  heatmap is a custom CSS-grid table** (per doc 11, open question 3 →
  "Recharts plus CSS-grid heatmap").
- **State**: React Context + `useReducer` (not Zustand). The state surface is
  small and a single reducer keeps updates immutable and easy to test. All
  actions from doc 07 are implemented.
- **Validation**: Zod, per the pack. `validateScenario` layers domain
  invariants (active ≤ total params, positive GPU memory) on top of the schema.
- **No Tailwind.** Hand-written CSS with design tokens was chosen to match the
  reference aesthetic precisely (see "Visual language" below). This keeps the
  bundle free of an unused utility framework.
- **Domain purity**: nothing in `src/domain/**` imports React. Charts never
  contain economics — they consume typed series from `src/domain/series.ts`.

## Economic model fidelity

- The numeric core mirrors the canonical `spec-reference/` formulas so that
  `spec-reference/test-vectors.json` stays valid. Those vectors are exercised
  directly in `src/domain/__tests__/formulas.test.ts`.
- **Weight-overhead multiplier**: doc 04 §3 suggests a 1.08–1.20 resident-memory
  multiplier. The canonical reference `formulas.ts` (which the test vectors and
  invariants are written against) uses raw weight memory in the feasibility
  calculation. To preserve vector compatibility and deterministic invariants,
  `residentModelMemoryGB` is kept equal to `weightMemoryGB` (multiplier = 1.0)
  and runtime overhead is represented through the separate, user-editable
  `reservedMemoryGB`. This is a deliberate, documented simplification.
- **KV residency**: default is the expected half-output residency
  (`input + output/2`), matching doc 11's recommended first-release choice. The
  field exists in UI state (`kvResidency`) for a future worst-case toggle.
- **Queueing**: the simple `ρ`-based proxy was implemented (doc 11 recommended
  first-release choice), not an M/M/c simulator. Percentile curves are labelled
  estimates everywhere they appear.
- **Tools** are modelled on the serial critical path (doc 11 recommendation).
- **Fallback-routing** small/medium/large costs are scaled from the current
  scenario's cost with illustrative failure probabilities, because the pack does
  not define separate per-tier pricing. This is labelled illustrative in the UI.

## Visual language (avianna.ai brief)

The animation/aesthetic brief pointed at avianna.ai. Its language is a
**restrained "paper" technical instrument**, which converges with the pack's own
design system (doc 06: "technical planning instrument… use short transitions
only where they clarify change… respect reduced motion"). Extracted and applied:

- Light paper palette (`--paper #F4F7FB`), teal accent (`--teal #15A39C`),
  hairline borders (`--line #D9E2EC`), small radii (4–6px), subtle shadows.
- Typography: **Inter** (UI), **Chivo Mono** (labels, numbers, code),
  **Source Serif 4** (section/headline display). Uppercase wide-tracked eyebrow
  labels.
- Motion: `scroll-behavior: smooth`; short `ease`/cubic-bezier transitions
  (0.15–0.55s); **IntersectionObserver scroll-reveal** (fade + 12px rise, fires
  once); animated interactive states (toggle slide, slider thumb, hover lift);
  drawer slide-in. All disabled under `prefers-reduced-motion`.

## Charts built

All 17 charts from doc 05 are implemented, including the full recommended
first-release set: token composition, context-vs-latency, output-vs-cost,
cache savings, batch throughput, throughput/latency frontier, KV heatmap,
context-vs-concurrency, load-vs-tail-latency, attention scaling (log-log),
parameter memory, active-vs-total scatter, tool amplification, retrieval
cost/quality proxy, expected-vs-worst-case, and cost-per-successful-task. A
budget-violation + degradation panel accompanies the predictability section.

## Testing

- **31 domain unit tests** cover every test-vector category plus the core
  invariants and numerical-safety edge cases from doc 09.
- **3 React render/smoke tests** mount the full app, navigate all eight
  sections, and mutate a control — guarding against runtime crashes / NaN.
- **5 Playwright e2e specs** (`tests/e2e/flows.spec.ts`) map to doc 09's
  E2E 1–5. See "Known limitation" for why they are not executed in CI here.

## Known limitations / environment notes

- **Screenshots / GIF**: the build environment lacks a usable headless-browser
  graphics stack (`libXdamage.so.1` missing, distro mirror firewalled), so no
  rendered screenshots are bundled. Run `npm run dev` locally to view; the
  jsdom render tests and a clean production build stand in as runtime proof.
- **Bundle size**: ~726 kB (Recharts dominates). Acceptable for an internal
  analytical tool; could be code-split with `manualChunks` if needed.
- **Calibration**: manual entry only (doc 11 recommendation). Calibrated mode
  relabels results; automatic coefficient fitting is intentionally out of scope
  for the first release.
- **URL state encoding**: local-storage persistence is implemented; compact URL
  encoding is left as a noted future enhancement (doc 03 "if practical").
