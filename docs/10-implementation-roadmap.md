# 10 — Implementation roadmap

## Phase 0 — Repository and guardrails

Deliver:

- Vite + React + TypeScript project;
- linting and formatting;
- Vitest and React Testing Library;
- Playwright;
- base theme and app shell;
- CI command for typecheck, test, and build.

Exit criteria:

- clean build;
- one smoke test;
- no console errors.

## Phase 1 — Domain model

Deliver:

- scenario types;
- validation;
- pure formulas;
- derived metrics selector;
- preset loading;
- unit tests from test vectors.

Exit criteria:

- all core invariants tested;
- expected and worst-case costs calculated;
- no React dependency in domain code.

## Phase 2 — Control system and headline metrics

Deliver:

- control rail;
- presets;
- baseline;
- reset;
- metric cards;
- causal explanation;
- assumptions drawer.

Exit criteria:

- every control updates metrics;
- invalid states handled;
- baseline delta works.

## Phase 3 — Request economics

Deliver:

- token composition;
- context-latency chart;
- output-cost chart;
- cache savings chart.

Exit criteria:

- prefill/decode split visible;
- chart summaries accessible;
- log scale works.

## Phase 4 — Serving and memory

Deliver:

- KV heatmap;
- concurrency curve;
- batch throughput chart;
- throughput-latency frontier;
- load-tail-latency chart.

Exit criteria:

- OOM cells marked;
- unstable queue region marked;
- SLA filter works.

## Phase 5 — Architecture

Deliver:

- attention scaling chart;
- parameter memory chart;
- active-vs-total scatter;
- dense/MoE explanatory content.

Exit criteria:

- full versus Flash asymptotics represented honestly;
- sliding-window and bounded retrieval shown separately;
- normalized-work warning present.

## Phase 6 — RAG, agents, and predictability

Deliver:

- retrieval cost/quality proxy;
- tool-call amplification;
- retries/fallback routing;
- expected/worst-case waterfall;
- budget violation logic;
- degradation recommendations.

Exit criteria:

- agent loops are hard-capped;
- worst-case cost cannot be lower than expected;
- recommendations derive from rules.

## Phase 7 — Comparison and portability

Deliver:

- compare up to four scenarios;
- sortable comparison table;
- export/import;
- local persistence;
- optional shareable URL.

Exit criteria:

- round-trip scenario fidelity;
- schema validation;
- baseline remains stable.

## Phase 8 — Polish

Deliver:

- responsive layout;
- keyboard navigation;
- screen-reader summaries;
- reduced motion;
- performance profiling;
- documentation;
- screenshots or walkthrough.

## Suggested implementation order within each chart

1. Generate pure typed data.
2. Render minimal chart.
3. Add axes and units.
4. Add selected/baseline markers.
5. Add OOM/invalid annotations.
6. Add accessible text summary.
7. Add formula disclosure.
8. Add tests.
9. Add polish.

## Scope control

First release should not include:

- live vendor pricing;
- production benchmark scraping;
- model-quality prediction;
- real cluster scheduling;
- exact discrete-event simulation;
- automatic hardware recommendations;
- energy/carbon claims without explicit data.

These can be added after the simulator’s causal model is trusted.
