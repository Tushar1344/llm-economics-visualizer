# 08 — State and data model

## Design rules

- Units belong in field names.
- Fractions use `0–1`; percentages shown in the UI convert at the edge.
- Parameter counts use billions in UI-friendly inputs but base counts internally where needed.
- Prices are per one million tokens.
- Durations use milliseconds in UI outputs and seconds internally where formulas are simpler.
- Every scenario includes a schema version.

## Primary scenario groups

### Request

```ts
interface RequestShape {
  systemTokens: number;
  userPromptTokens: number;
  historyTokens: number;
  retrievedChunks: number;
  retrievedChunkTokens: number;
  toolSchemaTokens: number;
  averageToolResultTokens: number;
  outputTokens: number;
  cacheHitRate: number;
}
```

### Model

```ts
type ArchitectureType = "dense" | "moe";

type AttentionMode =
  | "full"
  | "flash-full"
  | "sliding-window"
  | "block-sparse"
  | "linear-proxy";

interface ModelConfig {
  architecture: ArchitectureType;
  totalParametersB: number;
  activeParametersB: number;
  layers: number;
  hiddenSize: number;
  attentionHeads: number;
  kvHeads: number;
  headDim: number;
  weightPrecision: Precision;
  kvPrecision: Precision;
  attentionMode: AttentionMode;
  attentionWindowTokens: number;
  globalTokens: number;
}
```

### Serving

```ts
interface ServingConfig {
  numGpus: number;
  memoryPerGpuGB: number;
  reservedMemoryGB: number;
  gpuHourlyPrice: number;
  basePrefillTokensPerSecond: number;
  baseDecodeTokensPerSecond: number;
  batchSize: number;
  activeSequences: number;
  incomingRequestsPerSecond: number;
  realizedUtilization: number;
  kvAllocationOverhead: number;
  communicationPenalty: number;
}
```

### Tools and retrieval

```ts
interface AgentConfig {
  enabled: boolean;
  maxSteps: number;
  toolCallsPerStep: number;
  stepTerminationProbability: number;
  maxToolCalls: number;
  toolLatencyMs: number;
  toolCostPerCall: number;
  retryProbability: number;
  maxRetries: number;
}

interface RetrievalConfig {
  enabled: boolean;
  corpusTokens: number;
  retrievalCalls: number;
  retrievalLatencyMs: number;
  retrievalCostPerCall: number;
  rerankerLatencyMs: number;
  rerankerCostPerCall: number;
  qualityProxyEnabled: boolean;
}
```

### Pricing

```ts
type PricingMode = "provider-api" | "self-hosted" | "compare";

interface PricingConfig {
  mode: PricingMode;
  freshInputPricePerMTok: number;
  cachedInputPricePerMTok: number;
  outputPricePerMTok: number;
  providerBatchDiscount: number;
  cpuStorageNetworkCostPerRequest: number;
}
```

### Budgets

```ts
interface RequestBudgets {
  maxInputTokens: number;
  maxOutputTokens: number;
  maxToolCalls: number;
  maxRetries: number;
  maxLatencyMs: number;
  maxCostDollars: number;
  degradationPolicy:
    | "reject"
    | "reduce-context"
    | "reduce-output"
    | "reduce-tools"
    | "route-batch";
}
```

## Derived metrics

```ts
interface DerivedMetrics {
  totalInputTokens: number;
  cachedInputTokens: number;
  freshInputTokens: number;

  weightMemoryGB: number;
  kvMemoryPerRequestGB: number;
  totalKvMemoryGB: number;
  totalMemoryGB: number;
  memoryHeadroomGB: number;
  maxConcurrencyByMemory: number;
  isOom: boolean;

  prefillLatencyMs: number;
  decodeLatencyMs: number;
  toolLatencyMs: number;
  totalLatencyMs: number;

  maxServiceRequestsPerSecond: number;
  offeredLoad: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  p99LatencyMs: number;
  isQueueUnstable: boolean;

  expectedToolCalls: number;
  expectedRetries: number;

  apiCostDollars: number;
  selfHostedCostDollars: number;
  expectedCostDollars: number;
  worstCaseCostDollars: number;
  successProbability: number;
  costPerSuccessfulTaskDollars: number;

  budgetViolations: BudgetViolation[];
}
```

## Scenario metadata

```ts
interface Scenario {
  schemaVersion: 1;
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  mode: "illustrative" | "preset" | "calibrated";
  request: RequestShape;
  model: ModelConfig;
  serving: ServingConfig;
  agent: AgentConfig;
  retrieval: RetrievalConfig;
  pricing: PricingConfig;
  budgets: RequestBudgets;
  calibration?: CalibrationData;
}
```

## Import validation

Reject or repair:

- negative token counts;
- cache hit outside `0–1`;
- active parameters greater than total parameters;
- zero or negative GPU memory;
- zero or negative TPS;
- negative prices;
- step termination probability outside `0–1`;
- unsupported schema version.

Return a human-readable list of problems.

## Scenario migration

When schema changes:

```ts
migrateScenario(input: unknown): Scenario
```

- inspect version;
- apply sequential migrations;
- validate final result;
- preserve unknown metadata only if safe.
