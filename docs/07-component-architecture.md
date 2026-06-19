# 07 — Component architecture

## Application layers

```text
UI components
    ↓
View-model selectors
    ↓
Pure economic model
    ↓
Scenario state and presets
```

The economic model must not import React.

## Top-level structure

```tsx
<App>
  <ScenarioProvider>
    <AppShell>
      <Header />
      <Navigation />
      <ControlRail />
      <MainRoute>
        <HeadlineMetrics />
        <CausalExplanation />
        <VisualizationSection />
      </MainRoute>
      <AssumptionDrawer />
    </AppShell>
  </ScenarioProvider>
</App>
```

## Suggested component tree

```text
AppShell
├── Header
│   ├── ScenarioSelector
│   ├── BaselineButton
│   ├── CompareButton
│   ├── ImportButton
│   └── ExportButton
├── Navigation
├── ControlRail
│   ├── RequestControls
│   ├── ModelControls
│   ├── ServingControls
│   ├── RagControls
│   ├── AgentControls
│   ├── PricingControls
│   └── BudgetControls
├── HeadlineMetrics
│   └── MetricCard[]
├── CausalExplanation
├── ChartCard
│   ├── ChartHeader
│   ├── ChartToolbar
│   ├── ChartCanvas
│   ├── AccessibleSummary
│   └── FormulaDisclosure
├── ScenarioCompare
├── AssumptionDrawer
└── ToastRegion
```

## Domain modules

```text
src/domain/
├── types.ts
├── tokens.ts
├── memory.ts
├── latency.ts
├── throughput.ts
├── queueing.ts
├── cost.ts
├── agents.ts
├── retrieval.ts
├── attention.ts
├── validation.ts
└── index.ts
```

Or keep one `formulas.ts` for the first release and split later.

## Selectors

Derived outputs should be calculated through selectors:

```ts
selectTokenBreakdown(scenario)
selectMemoryMetrics(scenario)
selectLatencyMetrics(scenario)
selectThroughputMetrics(scenario)
selectCostMetrics(scenario)
selectAgentMetrics(scenario)
selectBudgetMetrics(scenario)
selectHeadlineMetrics(scenario)
```

Memoize selectors when they generate arrays.

## Curve generators

Do not let chart components contain economics.

Example:

```ts
generateContextLatencySeries(
  scenario,
  contextDomain
): ContextLatencyPoint[]
```

```ts
generateKvHeatmap(
  scenario,
  contexts,
  concurrencies
): KvHeatmapCell[]
```

```ts
generateAttentionScalingSeries(
  scenario,
  sequenceDomain
): AttentionScalingPoint[]
```

## State management

Use either:

- Zustand with immutable updates; or
- React Context + `useReducer`.

State shape:

```ts
interface AppState {
  currentScenario: Scenario;
  baselineScenario?: Scenario;
  comparedScenarios: Scenario[];
  ui: UiState;
}
```

Actions:

```text
updateRequest
updateModel
updateServing
updateRag
updateAgent
updatePricing
updateBudgets
applyPreset
resetScenario
duplicateScenario
pinBaseline
addComparison
removeComparison
importScenario
setCalibrationMode
```

## Numeric input handling

Maintain draft string input separately from parsed numeric state if needed.

Requirements:

- allow temporary blank input;
- validate on blur;
- clamp only after user intent is clear;
- show validation errors;
- never allow invalid values into domain calculations.

## Performance

- Generate 40–80 points for most line charts.
- Use logarithmic sampling for broad domains.
- Debounce heatmap generation by 50–150 ms.
- Memoize all series by scenario dependencies.
- Avoid rerendering the entire app for hover state.
- Use virtualization only for large comparison/data tables.

## Error boundaries

Place boundaries around:

- scenario import;
- each visualization section;
- comparison mode.

On calculation error:

- preserve the rest of the UI;
- show invalid inputs and formula context;
- offer reset to safe defaults.

## URL and persistence

Optional but valuable:

- persist the last scenario to local storage;
- encode shareable parameters in the URL;
- include schema version;
- migrate old scenario versions explicitly.
