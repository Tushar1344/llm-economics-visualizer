// Pure economic model. Deterministic, unit-aware, and safe against invalid
// inputs. No React imports. Numeric behaviour follows the canonical
// specs/formulas.ts so specs/test-vectors.json stays valid; additional
// display-only fields are layered on top without changing core outputs.

import type {
  AgentConfig,
  AttentionMode,
  BudgetMetrics,
  BudgetViolation,
  CostMetrics,
  DerivedMetrics,
  LatencyMetrics,
  MemoryMetrics,
  ModelConfig,
  Precision,
  Scenario,
  ThroughputMetrics,
  TokenMetrics,
} from "./types";

export const EPSILON = 1e-9;

export const BYTES_PER_ELEMENT: Record<Precision, number> = {
  fp32: 4,
  fp16: 2,
  bf16: 2,
  fp8: 1,
  int8: 1,
  int4: 0.5,
};

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(Math.max(value, min), max);
}

/** Finite-or-fallback guard for any displayed number. */
export function safe(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback;
}

// ---------------------------------------------------------------------------
// Agent step / retry expectations
// ---------------------------------------------------------------------------

export function expectedCappedGeometricSteps(
  terminationProbability: number,
  maxSteps: number,
): number {
  const p = clamp(terminationProbability, 0, 1);
  const steps = Math.max(1, Math.floor(maxSteps));
  const continuation = 1 - p;
  let expected = 0;
  for (let i = 0; i < steps; i += 1) {
    expected += continuation ** i;
  }
  return expected;
}

export function expectedRetries(
  retryProbability: number,
  maxRetries: number,
): number {
  const p = clamp(retryProbability, 0, 1);
  const cap = Math.max(0, Math.floor(maxRetries));
  let expected = 0;
  for (let i = 1; i <= cap; i += 1) {
    expected += p ** i;
  }
  return expected;
}

export function expectedToolCalls(agent: AgentConfig): number {
  if (!agent.enabled) return 0;
  const steps = expectedCappedGeometricSteps(
    agent.stepTerminationProbability,
    agent.maxSteps,
  );
  return Math.min(
    steps * Math.max(0, agent.toolCallsPerStep),
    Math.max(0, agent.maxToolCalls),
  );
}

// ---------------------------------------------------------------------------
// Token accounting
// ---------------------------------------------------------------------------

export function tokenMetrics(scenario: Scenario): TokenMetrics {
  const toolCalls = expectedToolCalls(scenario.agent);
  const expectedToolResultTokens =
    toolCalls * Math.max(0, scenario.request.averageToolResultTokens);

  const retrievedTokens = scenario.retrieval.enabled
    ? Math.max(0, scenario.request.retrievedChunks) *
      Math.max(0, scenario.request.retrievedChunkTokens)
    : 0;

  const totalInputTokens =
    Math.max(0, scenario.request.systemTokens) +
    Math.max(0, scenario.request.userPromptTokens) +
    Math.max(0, scenario.request.historyTokens) +
    retrievedTokens +
    Math.max(0, scenario.request.toolSchemaTokens) +
    expectedToolResultTokens;

  const cacheHitRate = clamp(scenario.request.cacheHitRate, 0, 1);
  const cachedInputTokens = totalInputTokens * cacheHitRate;
  const freshInputTokens = totalInputTokens - cachedInputTokens;

  return {
    totalInputTokens,
    cachedInputTokens,
    freshInputTokens,
    retrievedTokens,
    expectedToolCalls: toolCalls,
    expectedToolResultTokens,
    expectedSteps: expectedCappedGeometricSteps(
      scenario.agent.stepTerminationProbability,
      scenario.agent.maxSteps,
    ),
    expectedRetries: expectedRetries(
      scenario.agent.retryProbability,
      scenario.agent.maxRetries,
    ),
  };
}

// ---------------------------------------------------------------------------
// Memory
// ---------------------------------------------------------------------------

export function weightMemoryGB(model: ModelConfig): number {
  const bytes = BYTES_PER_ELEMENT[model.weightPrecision];
  return Math.max(0, model.totalParametersB) * bytes;
}

export function kvBytesPerToken(model: ModelConfig): number {
  return (
    2 *
    Math.max(1, model.layers) *
    Math.max(1, model.kvHeads) *
    Math.max(1, model.headDim) *
    BYTES_PER_ELEMENT[model.kvPrecision]
  );
}

/** KV memory in GB for a single sequence holding `liveTokens` tokens. */
export function kvMemoryGBForTokens(
  model: ModelConfig,
  liveTokens: number,
): number {
  return (Math.max(0, liveTokens) * kvBytesPerToken(model)) / 1e9;
}

export function memoryMetrics(scenario: Scenario): MemoryMetrics {
  const tokens = tokenMetrics(scenario);
  // Expected half-output residency (documented default, doc 04 §4).
  const averageLiveSequenceTokens =
    tokens.totalInputTokens + Math.max(0, scenario.request.outputTokens) / 2;

  const kvBpt = kvBytesPerToken(scenario.model);
  const kvPerRequest = (averageLiveSequenceTokens * kvBpt) / 1e9;

  const totalKvMemoryGB =
    kvPerRequest *
    Math.max(0, scenario.serving.activeSequences) *
    Math.max(1, scenario.serving.kvAllocationOverhead);

  const weights = weightMemoryGB(scenario.model);
  const totalGpuMemory =
    Math.max(0, scenario.serving.numGpus) *
    Math.max(0, scenario.serving.memoryPerGpuGB);

  const totalMemoryGB =
    weights + Math.max(0, scenario.serving.reservedMemoryGB) + totalKvMemoryGB;

  const headroom = totalGpuMemory - totalMemoryGB;

  const availableForKv = Math.max(
    0,
    totalGpuMemory - weights - Math.max(0, scenario.serving.reservedMemoryGB),
  );

  const maxConcurrencyByMemory =
    kvPerRequest <= EPSILON
      ? 0
      : Math.max(
          0,
          Math.floor(
            availableForKv /
              (kvPerRequest * Math.max(1, scenario.serving.kvAllocationOverhead)),
          ),
        );

  return {
    weightMemoryGB: weights,
    residentModelMemoryGB: weights,
    kvBytesPerToken: kvBpt,
    kvMemoryPerRequestGB: kvPerRequest,
    totalKvMemoryGB,
    totalMemoryGB,
    totalGpuMemoryGB: totalGpuMemory,
    memoryHeadroomGB: headroom,
    memoryUtilization:
      totalGpuMemory <= EPSILON ? 1 : totalMemoryGB / totalGpuMemory,
    maxConcurrencyByMemory,
    isOom: headroom < 0,
  };
}

// ---------------------------------------------------------------------------
// Attention scaling (normalized work, NOT invoice cost)
// ---------------------------------------------------------------------------

export function normalizedAttentionWork(
  mode: AttentionMode,
  n: number,
  options: { windowTokens: number; globalTokens: number },
): number {
  const tokens = Math.max(1, n);
  const window = Math.max(1, options.windowTokens);
  const global = Math.max(0, options.globalTokens);

  switch (mode) {
    case "full":
      return tokens ** 2;
    case "flash-full":
      // Same O(n^2) exponent, lower constant for memory traffic / kernel.
      return 0.55 * tokens ** 2;
    case "sliding-window":
      return 0.8 * tokens * Math.min(tokens, window);
    case "block-sparse":
      return 0.7 * (tokens * Math.min(tokens, window) + tokens * global);
    case "linear-proxy":
      return 20 * tokens;
    default: {
      const exhaustive: never = mode;
      return exhaustive;
    }
  }
}

export function batchEfficiency(batchSize: number): number {
  const b = Math.max(1, batchSize);
  return 1 + 2.2 * (1 - Math.exp(-(b - 1) / 8));
}

// ---------------------------------------------------------------------------
// Latency
// ---------------------------------------------------------------------------

export function latencyMetrics(scenario: Scenario): LatencyMetrics {
  const tokens = tokenMetrics(scenario);
  const n = Math.max(1, tokens.totalInputTokens);
  const referenceContext = 8_192;

  const opts = {
    windowTokens: scenario.model.attentionWindowTokens,
    globalTokens: scenario.model.globalTokens,
  };
  const currentWork = normalizedAttentionWork(
    scenario.model.attentionMode,
    n,
    opts,
  );
  const referenceWork = normalizedAttentionWork(
    scenario.model.attentionMode,
    referenceContext,
    opts,
  );

  const contextPressure = Math.max(currentWork / referenceWork, 0.05);
  const batchGain = batchEfficiency(scenario.serving.batchSize);

  const effectivePrefillTps =
    (Math.max(1, scenario.serving.basePrefillTokensPerSecond) * batchGain) /
    contextPressure ** 0.35;

  const parameterPenalty = Math.max(
    0.2,
    (Math.max(0.1, scenario.model.activeParametersB) / 7) ** 0.75,
  );

  const averageLiveContext = n + Math.max(0, scenario.request.outputTokens) / 2;
  const liveContextPenalty = 1 + averageLiveContext / 120_000;
  const communicationPenalty = Math.max(1, scenario.serving.communicationPenalty);

  const effectiveDecodeTps =
    (Math.max(1, scenario.serving.baseDecodeTokensPerSecond) *
      batchGain ** 0.5) /
    parameterPenalty /
    liveContextPenalty /
    communicationPenalty;

  const prefillLatencyMs = (n / effectivePrefillTps) * 1000;
  const decodeLatencyMs =
    (Math.max(0, scenario.request.outputTokens) / effectiveDecodeTps) * 1000;

  const retrievalLatencyMs = scenario.retrieval.enabled
    ? Math.max(0, scenario.retrieval.retrievalLatencyMs) +
      Math.max(0, scenario.retrieval.rerankerLatencyMs)
    : 0;

  const toolLatencyMs =
    tokens.expectedToolCalls * Math.max(0, scenario.agent.toolLatencyMs);

  const serviceLatencyMs =
    prefillLatencyMs + decodeLatencyMs + retrievalLatencyMs + toolLatencyMs;

  const maxServiceRequestsPerSecond =
    serviceLatencyMs <= EPSILON
      ? 0
      : Math.max(1, scenario.serving.batchSize) / (serviceLatencyMs / 1000);

  const offeredLoad =
    maxServiceRequestsPerSecond <= EPSILON
      ? Number.POSITIVE_INFINITY
      : Math.max(0, scenario.serving.incomingRequestsPerSecond) /
        maxServiceRequestsPerSecond;

  const queueMultiplier =
    offeredLoad >= 1 ? 50 : 1 / Math.max(1 - offeredLoad, 0.02);

  return {
    effectivePrefillTps,
    effectiveDecodeTps,
    prefillLatencyMs,
    decodeLatencyMs,
    retrievalLatencyMs,
    toolLatencyMs,
    serviceLatencyMs,
    maxServiceRequestsPerSecond,
    offeredLoad,
    p50LatencyMs: serviceLatencyMs * (1 + 0.15 * queueMultiplier),
    p95LatencyMs: serviceLatencyMs * (1 + 0.65 * queueMultiplier),
    p99LatencyMs: serviceLatencyMs * (1 + 1.2 * queueMultiplier),
    isQueueUnstable: offeredLoad >= 1,
  };
}

// ---------------------------------------------------------------------------
// Throughput
// ---------------------------------------------------------------------------

export function throughputMetrics(scenario: Scenario): ThroughputMetrics {
  const latency = latencyMetrics(scenario);
  const rawThroughputRps = latency.maxServiceRequestsPerSecond;
  // Effective throughput penalised by queue instability / memory feasibility.
  const memory = memoryMetrics(scenario);
  const feasible = memory.isOom ? 0.4 : 1;
  const stable = latency.offeredLoad >= 1 ? 0.6 : 1;
  const effectiveThroughputRps = rawThroughputRps * feasible * stable;

  const activeDecodeSequences = Math.max(1, scenario.serving.activeSequences);
  const tokenThroughput =
    latency.effectivePrefillTps +
    latency.effectiveDecodeTps * activeDecodeSequences;

  return { rawThroughputRps, effectiveThroughputRps, tokenThroughput };
}

// ---------------------------------------------------------------------------
// Quality proxy (NOT accuracy)
// ---------------------------------------------------------------------------

export function qualityProxy(scenario: Scenario): number | null {
  if (!scenario.retrieval.enabled || !scenario.retrieval.qualityProxyEnabled) {
    return null;
  }
  const chunks = Math.max(0, scenario.request.retrievedChunks);
  const baseQuality = 0.45;
  const retrievalGain = 0.45;
  const chunkScale = 6;
  const overloadPenalty = 0.0006;
  const usefulChunkThreshold = 16;

  const gain = retrievalGain * (1 - Math.exp(-chunks / chunkScale));
  const overload =
    overloadPenalty * Math.max(0, chunks - usefulChunkThreshold) ** 2;
  return clamp(baseQuality + gain - overload, 0, 1);
}

// ---------------------------------------------------------------------------
// Cost
// ---------------------------------------------------------------------------

export function costMetrics(scenario: Scenario): CostMetrics {
  const tokens = tokenMetrics(scenario);
  const latency = latencyMetrics(scenario);

  const apiInputCost =
    (tokens.freshInputTokens / 1e6) *
    Math.max(0, scenario.pricing.freshInputPricePerMTok);
  const apiCachedCost =
    (tokens.cachedInputTokens / 1e6) *
    Math.max(0, scenario.pricing.cachedInputPricePerMTok);
  const apiOutputCost =
    (Math.max(0, scenario.request.outputTokens) / 1e6) *
    Math.max(0, scenario.pricing.outputPricePerMTok);

  const toolCost =
    tokens.expectedToolCalls * Math.max(0, scenario.agent.toolCostPerCall);
  const retrievalCost = scenario.retrieval.enabled
    ? Math.max(0, scenario.retrieval.retrievalCalls) *
        Math.max(0, scenario.retrieval.retrievalCostPerCall) +
      Math.max(0, scenario.retrieval.rerankerCostPerCall)
    : 0;

  const discount = clamp(scenario.pricing.providerBatchDiscount, 0, 0.95);
  const apiCostDollars =
    (apiInputCost + apiCachedCost + apiOutputCost) * (1 - discount) +
    toolCost +
    retrievalCost;

  const occupiedGpuCost =
    ((latency.serviceLatencyMs / 1000) *
      Math.max(1, scenario.serving.numGpus) *
      Math.max(0, scenario.serving.gpuHourlyPrice)) /
    3600;

  const selfHostedCostDollars =
    occupiedGpuCost / Math.max(0.05, scenario.serving.realizedUtilization) +
    Math.max(0, scenario.pricing.cpuStorageNetworkCostPerRequest) +
    toolCost +
    retrievalCost;

  const baseCost =
    scenario.pricing.mode === "self-hosted"
      ? selfHostedCostDollars
      : apiCostDollars;

  const expectedCostDollars = baseCost * (1 + tokens.expectedRetries);

  // Worst-case envelope from hard budgets.
  const worstInputFresh = Math.max(0, scenario.budgets.maxInputTokens);
  const worstOutput = Math.max(0, scenario.budgets.maxOutputTokens);
  const worstTools = Math.max(0, scenario.budgets.maxToolCalls);
  const worstRetries = Math.max(0, scenario.budgets.maxRetries);

  const apiWorstCaseBase =
    (worstInputFresh / 1e6) *
      Math.max(0, scenario.pricing.freshInputPricePerMTok) +
    (worstOutput / 1e6) * Math.max(0, scenario.pricing.outputPricePerMTok) +
    worstTools * Math.max(0, scenario.agent.toolCostPerCall);

  const worstCaseCostDollars =
    scenario.pricing.mode === "self-hosted"
      ? Math.max(
          expectedCostDollars,
          ((scenario.budgets.maxLatencyMs / 1000) *
            Math.max(1, scenario.serving.numGpus) *
            Math.max(0, scenario.serving.gpuHourlyPrice)) /
            3600 /
            Math.max(0.05, scenario.serving.realizedUtilization),
        )
      : Math.max(expectedCostDollars, apiWorstCaseBase * (1 + worstRetries));

  const successProbability = clamp(
    1 - scenario.agent.retryProbability ** (scenario.agent.maxRetries + 1),
    0.01,
    1,
  );

  // Cache savings: cost at current hit rate vs. zero-cache counterfactual.
  const zeroCacheInputCost =
    (tokens.totalInputTokens / 1e6) *
    Math.max(0, scenario.pricing.freshInputPricePerMTok);
  const currentInputCost = apiInputCost + apiCachedCost;
  const cacheSavingsDollars = Math.max(0, zeroCacheInputCost - currentInputCost);

  return {
    apiInputCostDollars: apiInputCost,
    apiCachedCostDollars: apiCachedCost,
    apiOutputCostDollars: apiOutputCost,
    apiCostDollars,
    selfHostedCostDollars,
    expectedCostDollars,
    worstCaseCostDollars,
    worstCaseToExpectedRatio:
      worstCaseCostDollars / Math.max(expectedCostDollars, EPSILON),
    cacheSavingsDollars,
    successProbability,
    costPerSuccessfulTaskDollars:
      expectedCostDollars / Math.max(successProbability, 0.01),
  };
}

// ---------------------------------------------------------------------------
// Budgets + degradation recommendation
// ---------------------------------------------------------------------------

const DEGRADATION_COPY: Record<string, string> = {
  reject: "Reject the request and return a budget-exceeded error.",
  "reduce-context": "Trim history or retrieved context to fit the input budget.",
  "reduce-output": "Cap output tokens or switch to a progressive-disclosure answer.",
  "reduce-tools": "Lower max tool calls / retries and summarise intermediate evidence.",
  "route-batch": "Escalate to an asynchronous offline-batch job with a relaxed SLA.",
};

export function budgetMetrics(scenario: Scenario): BudgetMetrics {
  const tokens = tokenMetrics(scenario);
  const latency = latencyMetrics(scenario);
  const cost = costMetrics(scenario);
  const violations: BudgetViolation[] = [];

  if (tokens.totalInputTokens > scenario.budgets.maxInputTokens) {
    violations.push({
      field: "maxInputTokens",
      label: "Input tokens",
      current: tokens.totalInputTokens,
      limit: scenario.budgets.maxInputTokens,
      unit: "tok",
    });
  }
  if (scenario.request.outputTokens > scenario.budgets.maxOutputTokens) {
    violations.push({
      field: "maxOutputTokens",
      label: "Output tokens",
      current: scenario.request.outputTokens,
      limit: scenario.budgets.maxOutputTokens,
      unit: "tok",
    });
  }
  if (tokens.expectedToolCalls > scenario.budgets.maxToolCalls) {
    violations.push({
      field: "maxToolCalls",
      label: "Tool calls",
      current: tokens.expectedToolCalls,
      limit: scenario.budgets.maxToolCalls,
      unit: "calls",
    });
  }
  if (latency.p95LatencyMs > scenario.budgets.maxLatencyMs) {
    violations.push({
      field: "maxLatencyMs",
      label: "p95 latency",
      current: latency.p95LatencyMs,
      limit: scenario.budgets.maxLatencyMs,
      unit: "ms",
    });
  }
  if (cost.worstCaseCostDollars > scenario.budgets.maxCostDollars) {
    violations.push({
      field: "maxCostDollars",
      label: "Worst-case cost",
      current: cost.worstCaseCostDollars,
      limit: scenario.budgets.maxCostDollars,
      unit: "$",
    });
  }

  return {
    violations,
    worstCaseInputTokens: scenario.budgets.maxInputTokens,
    worstCaseOutputTokens: scenario.budgets.maxOutputTokens,
    recommendedAction:
      DEGRADATION_COPY[scenario.budgets.degradationPolicy] ??
      DEGRADATION_COPY.reject,
  };
}

// ---------------------------------------------------------------------------
// Aggregate
// ---------------------------------------------------------------------------

export function deriveMetrics(scenario: Scenario): DerivedMetrics {
  return {
    tokens: tokenMetrics(scenario),
    memory: memoryMetrics(scenario),
    latency: latencyMetrics(scenario),
    throughput: throughputMetrics(scenario),
    cost: costMetrics(scenario),
    budgets: budgetMetrics(scenario),
    qualityProxy: qualityProxy(scenario),
  };
}
