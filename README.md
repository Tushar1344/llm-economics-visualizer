# LLM Economics Visualizer

An interactive, educational economic simulator for LLM inference. Change request,
model, serving, retrieval, cache, agent, pricing, and budget parameters and
immediately see how they ripple through token work → memory → concurrency →
queueing → expected and worst-case cost → cost per successful task.

It is **not** a benchmark. Every default is synthetic and clearly labelled; the
goal is causal intuition with transparent, honest math.

> Built from the `llm-economics-react-architect-pack` specification. The original
> architect documents are vendored under `docs/` and `spec-reference/` for
> provenance; implementation deviations are recorded in `DECISIONS.md`.

## Quick start

```bash
npm install
npm run dev          # http://localhost:5173
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server with HMR. |
| `npm run build` | Type-check (`tsc -b`) and build the production bundle to `dist/`. |
| `npm run preview` | Serve the production build locally. |
| `npm run typecheck` | Type-check only, no emit. |
| `npm test` | Run the Vitest unit + render suite (34 tests). |
| `npm run test:watch` | Vitest in watch mode. |
| `npm run e2e` | Run the Playwright end-to-end flows (needs `npx playwright install`). |

## What you can do

- **Eight sections**: Overview, Request, Serving, Architecture, RAG & Agents,
  Predictability, Compare, Assumptions.
- **Live controls** for every parameter group, each slider paired with a numeric
  input (log-scaled where the domain is wide), with validation on blur.
- **Six headline metric cards** with baseline deltas and a one-line cause.
- **A deterministic "What changed" causal note** generated from metric deltas —
  not from an LLM.
- **17 charts** including a custom KV-cache pressure heatmap, an attention
  scaling log-log comparison, a throughput/latency Pareto frontier, tool-call
  amplification, and expected-vs-worst-case cost.
- **Scenario system**: presets, reset, duplicate, pin baseline, compare up to
  four, and lossless JSON export/import (Zod-validated).
- **Assumptions drawer** with every coefficient, a formula glossary, calibration
  mode, and persistent interpretation warnings.
- **Accessibility**: keyboard-operable controls, visible focus rings, chart text
  summaries, heatmap cell labels, and `prefers-reduced-motion` support.

## Project structure

```text
llm-economics-visualizer/
├── index.html
├── package.json · tsconfig.json · vite.config.ts · playwright.config.ts
├── docs/                      # vendored architect specification (11 docs)
├── spec-reference/            # original input-schema, presets, test-vectors
├── src/
│   ├── main.tsx · App.tsx · styles.css   # entry, shell, design system
│   ├── domain/               # pure economic model (no React)
│   │   ├── types.ts          # scenario + derived-metric types
│   │   ├── formulas.ts       # tokens, memory, latency, throughput, cost, budgets
│   │   ├── series.ts         # curve / heatmap generators
│   │   ├── explanation.ts    # rule-based causal explanation
│   │   ├── validation.ts     # Zod schema + import validation + migration
│   │   ├── index.ts
│   │   └── __tests__/        # vectors + invariants + safety tests
│   ├── data/presets.ts       # preset scenarios (+ journey variants)
│   ├── state/store.tsx       # Context + useReducer, localStorage persistence
│   ├── hooks/useReveal.ts    # IntersectionObserver scroll reveal
│   ├── lib/                  # format helpers, chart theme tokens
│   ├── components/
│   │   ├── Header · Navigation · ControlRail · AssumptionDrawer
│   │   ├── HeadlineMetrics · CausalExplanation · ChartCard · ErrorBoundary
│   │   ├── primitives.tsx    # slider, segmented, toggle, control group, badge
│   │   ├── ScenarioCompare.tsx
│   │   └── charts/           # Request / Serving / Architecture / RagAgent /
│   │                         #   Predictability charts + KvHeatmap
│   ├── sections/Sections.tsx # section composition
│   └── __tests__/app.test.tsx
└── tests/e2e/flows.spec.ts   # 5 Playwright flows (E2E 1–5)
```

## The model in one breath

```text
Request shape
→ token & attention work        (prefill vs decode kept separate)
→ weights & KV-cache memory      (active vs total params kept separate)
→ batch & concurrency feasibility
→ throughput & queueing          (ρ-based tail latency)
→ expected & worst-case cost     (hard budgets bound the envelope)
→ successful-task economics      (failure & retries priced in)
```

Modeling rules honored: prefill ≠ decode; provider price is **not** inherently
quadratic; the full-attention curve is **normalized work**, not invoice cost;
FlashAttention is a constant-factor improvement, not sub-quadratic; sliding
window is ~`O(n·w)`; bounded retrieval fixes query-time context; active
parameters drive per-token compute while total parameters drive memory; invalid
/ OOM regions are clamped and clearly marked.

## Testing & acceptance

- Domain functions are tested independently of React using
  `spec-reference/test-vectors.json` plus the doc 09 invariants (worst-case ≥
  expected, KV monotonic in context, OOM ⇔ negative headroom, ρ ≥ 1 ⇒ unstable,
  etc.) and numerical-safety edge cases.
- App render tests confirm every section mounts and control changes never
  produce a crash or `NaN`.
- `tests/e2e/flows.spec.ts` covers context shock, the batch frontier, agent
  budget violations, dense-vs-MoE, and export/import round-trips.

## License / status

Internal research preview. Defaults are illustrative and must be calibrated
before any capacity-planning use.
