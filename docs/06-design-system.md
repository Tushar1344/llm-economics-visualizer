# 06 — Design system

## Visual character

The interface should feel like a technical planning instrument, not a crypto dashboard or toy simulator.

Traits:

- restrained;
- legible;
- analytical;
- high-information but not cramped;
- neutral about vendors;
- explicit about uncertainty.

## Color semantics

Use a color-blind-safe palette.

Recommended semantic roles:

- Baseline: neutral gray
- Current scenario: blue
- Improvement/savings: green
- Caution: amber
- Invalid/OOM/unstable: red
- Expected: solid fill
- Worst-case: hatched or outlined fill
- Synthetic/un-calibrated: dotted line

Do not encode architecture categories using red/green alone.

## Typography

- UI: a modern sans-serif.
- Numeric metrics: tabular figures.
- Formulas and code: monospace.
- Use sentence case.
- Avoid all-caps except compact status labels.

## Cards

Headline metric card structure:

```text
Label
Primary value
Delta from baseline
Confidence/status label
One-line cause
```

Example:

```text
Maximum concurrency
27 requests
▼ 87% from baseline
Estimated
KV cache grew 8× with context.
```

## Controls

- Use sliders only when the domain is continuous and immediate exploration matters.
- Pair every slider with a numeric input.
- Use logarithmic sliders for:
  - context tokens;
  - parameter counts;
  - corpus size;
  - RPS over wide ranges.
- Use segmented controls for:
  - API vs self-hosted;
  - dense vs MoE;
  - attention mode;
  - linear vs log chart scale.
- Show units in the input, not only the label.
- Show min, max, and current value.
- Show when a control is overridden by a preset or calibration.

## Explanations

Every chart should have:

- `What this means`
- `Formula`
- `Assumptions`
- `Ways to improve`

These may be collapsed, but should be one click away.

## Accessibility

- All controls keyboard operable.
- Visible focus indicators.
- Minimum 4.5:1 contrast for normal text.
- Charts have textual summaries.
- Heatmap cells have accessible names.
- Tooltips are keyboard reachable or duplicated in a data table.
- Respect reduced motion.
- Do not animate every update; use short transitions only where they clarify change.

## Responsive behavior

Desktop:

- two-column dashboard;
- sticky controls and metrics.

Tablet:

- collapsible control rail;
- charts full width.

Mobile:

- control groups in accordions;
- one chart per row;
- sticky scenario summary;
- no hover-only interactions.

## Copy rules

Prefer:

- `Estimated total latency`
- `Normalized attention work`
- `Memory-feasible concurrency`
- `Synthetic quality proxy`
- `Worst-case request cost`

Avoid:

- `True cost`
- `Exact latency`
- `Model intelligence`
- `Quadratic API price`
- `Guaranteed throughput`
