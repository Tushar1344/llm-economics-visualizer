// Curve / series generators. Chart components must not contain economics;
// they consume the typed series produced here.

import {
  costMetrics,
  latencyMetrics,
  memoryMetrics,
  kvMemoryGBForTokens,
  normalizedAttentionWork,
  qualityProxy,
  throughputMetrics,
  BYTES_PER_ELEMENT,
} from "./formulas";
import type {
  AttentionMode,
  Precision,
  Scenario,
} from "./types";

/** Log-spaced domain sampler; always includes the endpoints. */
export function logSpace(min: number, max: number, count: number): number[] {
  if (min <= 0) min = 1;
  if (max <= min) return [min];
  const out: number[] = [];
  const logMin = Math.log10(min);
  const logMax = Math.log10(max);
  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1);
    out.push(Math.round(10 ** (logMin + t * (logMax - logMin))));
  }
  return [...new Set(out)];
}

export function linSpace(min: number, max: number, count: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i += 1) {
    out.push(Math.round(min + ((max - min) * i) / (count - 1)));
  }
  return [...new Set(out)];
}

// Build a scenario with overridden context expressed via historyTokens, so the
// total input lands near `contextTokens`.
function withContextTokens(scenario: Scenario, contextTokens: number): Scenario {
  const fixed =
    Math.max(0, scenario.request.systemTokens) +
    Math.max(0, scenario.request.userPromptTokens) +
    Math.max(0, scenario.request.toolSchemaTokens) +
    (scenario.retrieval.enabled
      ? Math.max(0, scenario.request.retrievedChunks) *
        Math.max(0, scenario.request.retrievedChunkTokens)
      : 0);
  const history = Math.max(0, contextTokens - fixed);
  return {
    ...scenario,
    request: { ...scenario.request, historyTokens: history },
  };
}

export interface ContextLatencyPoint {
  contextTokens: number;
  prefillSeconds: number;
  decodeSeconds: number;
  totalSeconds: number;
  isOom: boolean;
}

export function generateContextLatencySeries(
  scenario: Scenario,
  domain = logSpace(1_000, 256_000, 48),
): ContextLatencyPoint[] {
  return domain.map((contextTokens) => {
    const s = withContextTokens(scenario, contextTokens);
    const l = latencyMetrics(s);
    const m = memoryMetrics(s);
    return {
      contextTokens,
      prefillSeconds: l.prefillLatencyMs / 1000,
      decodeSeconds: l.decodeLatencyMs / 1000,
      totalSeconds: l.serviceLatencyMs / 1000,
      isOom: m.isOom,
    };
  });
}

export interface OutputCostPoint {
  outputTokens: number;
  apiCost: number;
  selfHostedCost: number;
}

export function generateOutputCostSeries(
  scenario: Scenario,
  domain = linSpace(0, 8_000, 41),
): OutputCostPoint[] {
  return domain.map((outputTokens) => {
    const s = {
      ...scenario,
      request: { ...scenario.request, outputTokens },
    };
    const c = costMetrics(s);
    return {
      outputTokens,
      apiCost: c.apiCostDollars,
      selfHostedCost: c.selfHostedCostDollars,
    };
  });
}

export interface CacheSavingsPoint {
  cacheHitRate: number;
  apiCost: number;
  ttftSeconds: number;
}

export function generateCacheSeries(scenario: Scenario): CacheSavingsPoint[] {
  const out: CacheSavingsPoint[] = [];
  for (let r = 0; r <= 1.0001; r += 0.05) {
    const hit = Math.min(1, r);
    const s = {
      ...scenario,
      request: { ...scenario.request, cacheHitRate: hit },
    };
    const c = costMetrics(s);
    const l = latencyMetrics(s);
    out.push({
      cacheHitRate: hit,
      apiCost: c.apiCostDollars,
      ttftSeconds: l.prefillLatencyMs / 1000,
    });
  }
  return out;
}

export interface BatchThroughputPoint {
  batchSize: number;
  rawThroughput: number;
  effectiveThroughput: number;
  p95Latency: number;
  isOom: boolean;
}

export function generateBatchSeries(
  scenario: Scenario,
  maxBatch = 64,
): BatchThroughputPoint[] {
  const out: BatchThroughputPoint[] = [];
  for (let b = 1; b <= maxBatch; b += b < 8 ? 1 : b < 24 ? 2 : 4) {
    const s = {
      ...scenario,
      serving: { ...scenario.serving, batchSize: b, activeSequences: b },
    };
    const t = throughputMetrics(s);
    const l = latencyMetrics(s);
    const m = memoryMetrics(s);
    out.push({
      batchSize: b,
      rawThroughput: t.rawThroughputRps,
      effectiveThroughput: t.effectiveThroughputRps,
      p95Latency: l.p95LatencyMs,
      isOom: m.isOom,
    });
  }
  return out;
}

export interface KvHeatmapCell {
  contextTokens: number;
  concurrency: number;
  fraction: number; // total memory / available GPU memory
  band: "safe" | "caution" | "critical" | "oom";
}

export function generateKvHeatmap(
  scenario: Scenario,
  contexts = logSpace(2_000, 256_000, 9),
  concurrencies = [1, 2, 4, 8, 16, 32, 64, 128],
): KvHeatmapCell[] {
  const m = memoryMetrics(scenario);
  const totalGpu = m.totalGpuMemoryGB;
  const fixed = m.weightMemoryGB + Math.max(0, scenario.serving.reservedMemoryGB);
  const overhead = Math.max(1, scenario.serving.kvAllocationOverhead);
  const cells: KvHeatmapCell[] = [];
  for (const concurrency of concurrencies) {
    for (const contextTokens of contexts) {
      const liveTokens =
        contextTokens + Math.max(0, scenario.request.outputTokens) / 2;
      const kvPer = kvMemoryGBForTokens(scenario.model, liveTokens) * overhead;
      const total = fixed + kvPer * concurrency;
      const fraction = totalGpu <= 0 ? 1 : total / totalGpu;
      const band =
        fraction > 1
          ? "oom"
          : fraction > 0.9
            ? "critical"
            : fraction > 0.7
              ? "caution"
              : "safe";
      cells.push({ contextTokens, concurrency, fraction, band });
    }
  }
  return cells;
}

export interface ConcurrencyPoint {
  contextTokens: number;
  fp16: number;
  fp8: number;
  int8: number;
}

function concurrencyAtPrecision(
  scenario: Scenario,
  contextTokens: number,
  kvPrecision: Precision,
): number {
  const s: Scenario = {
    ...scenario,
    model: { ...scenario.model, kvPrecision },
    request: { ...scenario.request },
  };
  const live = contextTokens + Math.max(0, scenario.request.outputTokens) / 2;
  const overhead = Math.max(1, scenario.serving.kvAllocationOverhead);
  const kvPer = kvMemoryGBForTokens(s.model, live) * overhead;
  const m = memoryMetrics(scenario);
  const available = Math.max(
    0,
    m.totalGpuMemoryGB -
      m.weightMemoryGB -
      Math.max(0, scenario.serving.reservedMemoryGB),
  );
  return kvPer <= 0 ? 0 : Math.max(0, Math.floor(available / kvPer));
}

export function generateConcurrencySeries(
  scenario: Scenario,
  domain = logSpace(2_000, 256_000, 40),
): ConcurrencyPoint[] {
  return domain.map((contextTokens) => ({
    contextTokens,
    fp16: concurrencyAtPrecision(scenario, contextTokens, "fp16"),
    fp8: concurrencyAtPrecision(scenario, contextTokens, "fp8"),
    int8: concurrencyAtPrecision(scenario, contextTokens, "int8"),
  }));
}

export interface AttentionScalingPoint {
  sequence: number;
  full: number;
  flash: number;
  sliding: number;
  sparse: number;
  linear: number;
  retrieval: number;
}

export function generateAttentionScalingSeries(
  scenario: Scenario,
  domain = logSpace(1_000, 1_000_000, 50),
): AttentionScalingPoint[] {
  const opts = {
    windowTokens: scenario.model.attentionWindowTokens,
    globalTokens: scenario.model.globalTokens,
  };
  const boundedContext =
    Math.max(0, scenario.request.systemTokens) +
    Math.max(0, scenario.request.userPromptTokens) +
    Math.max(0, scenario.request.retrievedChunks) *
      Math.max(0, scenario.request.retrievedChunkTokens);
  return domain.map((sequence) => {
    const modes: AttentionMode[] = [
      "full",
      "flash-full",
      "sliding-window",
      "block-sparse",
      "linear-proxy",
    ];
    const [full, flash, sliding, sparse, linear] = modes.map((mode) =>
      normalizedAttentionWork(mode, sequence, opts),
    );
    // Bounded retrieval: query-time work fixed by retrieved context, not corpus.
    const retrieval = normalizedAttentionWork(
      scenario.model.attentionMode,
      Math.max(1, boundedContext),
      opts,
    );
    return { sequence, full, flash, sliding, sparse, linear, retrieval };
  });
}

export interface ParamMemoryPoint {
  totalParametersB: number;
  fp16: number;
  int8: number;
  int4: number;
}

export function generateParamMemorySeries(
  domain = logSpace(1, 1_000, 50),
): ParamMemoryPoint[] {
  return domain.map((totalParametersB) => ({
    totalParametersB,
    fp16: totalParametersB * BYTES_PER_ELEMENT.fp16,
    int8: totalParametersB * BYTES_PER_ELEMENT.int8,
    int4: totalParametersB * BYTES_PER_ELEMENT.int4,
  }));
}

export interface TailLatencyPoint {
  load: number;
  p50: number;
  p95: number;
  p99: number;
}

export function generateTailLatencySeries(
  scenario: Scenario,
): TailLatencyPoint[] {
  const l = latencyMetrics(scenario);
  const maxRps = Math.max(l.maxServiceRequestsPerSecond, 1e-6);
  const out: TailLatencyPoint[] = [];
  for (let rho = 0.05; rho <= 1.2001; rho += 0.05) {
    const s: Scenario = {
      ...scenario,
      serving: {
        ...scenario.serving,
        incomingRequestsPerSecond: rho * maxRps,
      },
    };
    const lm = latencyMetrics(s);
    out.push({
      load: Number(rho.toFixed(2)),
      p50: lm.p50LatencyMs,
      p95: lm.p95LatencyMs,
      p99: lm.p99LatencyMs,
    });
  }
  return out;
}

export interface ToolAmplificationPoint {
  maxToolCalls: number;
  modelInput: number;
  modelOutput: number;
  toolApi: number;
  retryOverhead: number;
  contextGrowthTokens: number;
}

export function generateToolAmplificationSeries(
  scenario: Scenario,
  maxCalls = 20,
): ToolAmplificationPoint[] {
  const out: ToolAmplificationPoint[] = [];
  for (let calls = 0; calls <= maxCalls; calls += 1) {
    const s: Scenario = {
      ...scenario,
      agent: {
        ...scenario.agent,
        enabled: true,
        maxToolCalls: calls,
        maxSteps: Math.max(scenario.agent.maxSteps, calls + 1),
        toolCallsPerStep: Math.max(1, scenario.agent.toolCallsPerStep),
      },
    };
    const c = costMetrics(s);
    const t = throughputMetrics(s);
    void t;
    const modelInput = c.apiInputCostDollars + c.apiCachedCostDollars;
    const modelOutput = c.apiOutputCostDollars;
    const toolApi =
      calls * Math.max(0, scenario.agent.toolCostPerCall) +
      (scenario.retrieval.enabled
        ? scenario.retrieval.retrievalCalls * scenario.retrieval.retrievalCostPerCall
        : 0);
    const retryOverhead = c.expectedCostDollars - c.apiCostDollars;
    const contextGrowthTokens =
      calls * Math.max(0, scenario.request.averageToolResultTokens);
    out.push({
      maxToolCalls: calls,
      modelInput,
      modelOutput,
      toolApi,
      retryOverhead: Math.max(0, retryOverhead),
      contextGrowthTokens,
    });
  }
  return out;
}

export interface RetrievalQualityPoint {
  chunks: number;
  cost: number;
  quality: number | null;
}

export function generateRetrievalSeries(
  scenario: Scenario,
  maxChunks = 40,
): RetrievalQualityPoint[] {
  const out: RetrievalQualityPoint[] = [];
  for (let chunks = 0; chunks <= maxChunks; chunks += 1) {
    const s: Scenario = {
      ...scenario,
      retrieval: { ...scenario.retrieval, enabled: true, qualityProxyEnabled: true },
      request: { ...scenario.request, retrievedChunks: chunks },
    };
    const c = costMetrics(s);
    out.push({ chunks, cost: c.apiCostDollars, quality: qualityProxy(s) });
  }
  return out;
}

export interface ExpectedWorstPoint {
  category: string;
  expected: number;
  worstCase: number;
}

export function generateExpectedVsWorst(
  scenario: Scenario,
): ExpectedWorstPoint[] {
  const c = costMetrics(scenario);
  const tokensExpected = c.apiInputCostDollars + c.apiCachedCostDollars + c.apiOutputCostDollars;
  const tokensWorst =
    (scenario.budgets.maxInputTokens / 1e6) * scenario.pricing.freshInputPricePerMTok +
    (scenario.budgets.maxOutputTokens / 1e6) * scenario.pricing.outputPricePerMTok;
  const toolsExpected =
    costMetrics(scenario).apiCostDollars - tokensExpected;
  const toolsWorst = scenario.budgets.maxToolCalls * scenario.agent.toolCostPerCall;
  const retriesExpected = c.expectedCostDollars - c.apiCostDollars;
  const retriesWorst =
    tokensWorst * scenario.budgets.maxRetries;
  return [
    { category: "Model tokens", expected: tokensExpected, worstCase: tokensWorst },
    { category: "Tools", expected: Math.max(0, toolsExpected), worstCase: Math.max(0, toolsWorst) },
    { category: "Retries", expected: Math.max(0, retriesExpected), worstCase: Math.max(0, retriesWorst) },
  ];
}

export interface RoutingStrategyPoint {
  strategy: string;
  costPerSuccess: number;
  successProbability: number;
  expectedCost: number;
}

// Illustrative fallback-routing economics using the scenario's pricing as the
// "large" model and synthetic scaled-down small/medium variants.
export function generateRoutingComparison(
  scenario: Scenario,
): RoutingStrategyPoint[] {
  const large = costMetrics(scenario).apiCostDollars;
  const medium = large * 0.45;
  const small = large * 0.18;

  const pSmallFail = 0.4;
  const pMediumFail = 0.22;
  const pLargeFail = 0.08;

  const strategies: RoutingStrategyPoint[] = [];

  const make = (
    strategy: string,
    expectedCost: number,
    failProduct: number,
  ): RoutingStrategyPoint => {
    const successProbability = Math.max(0.01, 1 - failProduct);
    return {
      strategy,
      expectedCost,
      successProbability,
      costPerSuccess: expectedCost / successProbability,
    };
  };

  strategies.push(make("Always small", small, pSmallFail));
  strategies.push(make("Always medium", medium, pMediumFail));
  strategies.push(make("Always large", large, pLargeFail));
  strategies.push(
    make(
      "Small → medium",
      small + pSmallFail * medium,
      pSmallFail * pMediumFail,
    ),
  );
  strategies.push(
    make(
      "Small → medium → large",
      small + pSmallFail * medium + pSmallFail * pMediumFail * large,
      pSmallFail * pMediumFail * pLargeFail,
    ),
  );

  return strategies;
}
