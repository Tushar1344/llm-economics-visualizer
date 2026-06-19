# 11 — Critical decisions and risks

## Decision 1: Educational model versus benchmark

Choice: educational model with calibration.

Reason:

A universal hardware-accurate inference model would create false precision. Kernel, quantization, parallelism, scheduling, interconnect, model shape, and workload distributions materially change results.

UI consequence:

Every result is labeled:

- illustrative estimate;
- preset estimate; or
- calibrated estimate.

## Decision 2: Do not equate asymptotic work with provider billing

Risk:

Users may see `O(n²)` and infer their invoice must grow quadratically.

Mitigation:

- call the chart `normalized attention work`;
- display API cost separately using explicit token prices;
- include a warning in tooltips and formula disclosures.

## Decision 3: FlashAttention is not a sub-quadratic algorithm

Risk:

Marketing language may encourage users to interpret “faster attention” as linear scaling.

Mitigation:

Render FlashAttention with the same exponent as exact full attention and a lower coefficient.

## Decision 4: Quality is not predictable from system variables alone

Risk:

A chart could imply a precise answer-quality optimum.

Mitigation:

- label it `quality proxy`;
- allow it to be disabled;
- do not use it in a single opaque recommendation score;
- invite calibration from real evaluations.

## Decision 5: Queueing is a major source of nonlinear user experience

Risk:

A simple average service-time model hides p95 and p99 latency.

Mitigation:

- include load and tail latency;
- mark `rho >= 1` unstable;
- label percentile curves as estimates;
- optionally add a stronger queue simulation later.

## Decision 6: Context length and batch size interact multiplicatively in KV memory

Risk:

Separate one-dimensional charts can hide this.

Mitigation:

Make the KV heatmap a first-class visualization, not an advanced view.

## Decision 7: Agent costs require expected and worst-case views

Risk:

Expected cost can look harmless even when unbounded loops create severe tail risk.

Mitigation:

Always display:

- expected steps;
- hard maximum steps;
- expected cost;
- worst-case cost;
- budget violations;
- termination policy.

## Decision 8: Model routing must include failure economics

Risk:

“Use the smallest model” may increase retries and human correction.

Mitigation:

Compare cost per successful task and fallback expected cost.

## Decision 9: MoE needs two parameter dimensions

Risk:

A single parameter count misrepresents either compute or deployment.

Mitigation:

Always collect and display:

- total parameters;
- active parameters;
- routing/communication penalty.

## Decision 10: Bounded retrieval is sublinear only for query-time model context

Risk:

Users may conclude corpus size is free.

Mitigation:

Show separate indexing, storage, retrieval, and reranking costs.

## Decision 11: Absolute values should never dominate the teaching

Risk:

Synthetic defaults may be mistaken for vendor benchmarks.

Mitigation:

- emphasize ratios and deltas;
- show baseline comparison;
- expose calibration;
- include a persistent synthetic-data badge.

## Decision 12: A single dashboard can become cognitively overloaded

Risk:

Too many controls and charts reduce learning.

Mitigation:

- progressive disclosure;
- route-based sections;
- presets;
- “show advanced controls” toggle;
- causal explanations after each change.

## Open questions for implementation

1. Should queueing use a simple proxy or optional M/M/c?
2. Should scenario state be URL-encoded or stored behind share IDs?
3. Should charts use Recharts only, or D3 for the heatmap?
4. Should comparison support a user-defined objective function?
5. Should calibration fit coefficients automatically or only store entered values?
6. Should tool calls be modeled serially, in parallel, or both?
7. Should KV residency use expected half-output or worst-case full-output by default?

Recommended first-release choices:

- simple queue proxy;
- local JSON export/import;
- Recharts plus CSS-grid heatmap;
- no automatic winner;
- manual calibration;
- serial critical-path tools with optional parallel count;
- expected half-output residency, with worst-case toggle.
