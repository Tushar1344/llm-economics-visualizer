# 04 — Economic model

## Modeling philosophy

The simulator must be:

- deterministic;
- transparent;
- unit-aware;
- monotonic where the relationship is intended to be monotonic;
- explicit about synthetic coefficients;
- safe against invalid values;
- easy to calibrate.

It should not attempt to reproduce every kernel, scheduler, interconnect, and vendor pricing detail.

## 1. Token accounting

```text
freshInputTokens =
  max(totalInputTokens - cachedInputTokens, 0)

totalInputTokens =
  systemTokens
  + userPromptTokens
  + historyTokens
  + retrievedTokens
  + toolSchemaTokens
  + toolResultTokens
```

```text
cachedInputTokens =
  totalInputTokens × cacheHitRate
```

Clamp cache hit rate to `[0, 1]`.

## 2. Provider/API cost

```text
apiInputCost =
  freshInputTokens / 1e6 × freshInputPricePerMTok

apiCachedCost =
  cachedInputTokens / 1e6 × cachedInputPricePerMTok

apiOutputCost =
  outputTokens / 1e6 × outputPricePerMTok

toolExternalCost =
  expectedToolCalls × toolCostPerCall

retrievalCost =
  retrievalCalls × retrievalCostPerCall

apiCostPerRequest =
  apiInputCost
  + apiCachedCost
  + apiOutputCost
  + toolExternalCost
  + retrievalCost
```

Provider prices must be user-editable. Do not ship live vendor prices as authoritative defaults.

## 3. Model-weight memory

```text
weightMemoryGB =
  totalParameters × bytesPerWeight / 1e9
```

Illustrative bytes per weight:

- FP32: 4
- FP16/BF16: 2
- FP8/INT8: 1
- INT4: 0.5

Add configurable overhead:

```text
residentModelMemoryGB =
  weightMemoryGB × weightOverheadMultiplier
```

Default multiplier can be 1.08–1.20 for educational use, but label it synthetic.

## 4. KV-cache memory

Per active sequence:

```text
kvBytesPerToken =
  2
  × layers
  × kvHeads
  × headDim
  × bytesPerKvElement
```

The `2` is for key and value.

```text
kvMemoryPerRequestGB =
  liveSequenceTokens
  × kvBytesPerToken
  / 1e9
```

```text
totalKvMemoryGB =
  activeSequences
  × kvMemoryPerRequestGB
  × kvAllocationOverhead
```

`liveSequenceTokens` should normally be:

```text
inputTokens + averageGeneratedTokensResident
```

For a simple upper bound, use:

```text
inputTokens + outputTokens
```

For a more realistic expected value during decode, use:

```text
inputTokens + outputTokens / 2
```

Expose the choice.

## 5. Memory feasibility

```text
totalGpuMemoryGB =
  numGpus × memoryPerGpuGB

availableKvMemoryGB =
  totalGpuMemoryGB
  - residentModelMemoryGB
  - reservedRuntimeMemoryGB
```

```text
maxConcurrencyByMemory =
  floor(availableKvMemoryGB / kvMemoryPerRequestGB)
```

Clamp at zero.

OOM if:

```text
residentModelMemoryGB
+ reservedRuntimeMemoryGB
+ totalKvMemoryGB
> totalGpuMemoryGB
```

## 6. Attention-work scaling

This chart represents normalized work, not price.

Let `n = contextTokens`.

### Exact full attention

```text
normalizedAttentionWork = c × n²
```

### FlashAttention

```text
normalizedAttentionWork = cFlash × n²
```

`cFlash < c` represents lower memory traffic and better kernel efficiency. The asymptotic exponent remains 2.

### Sliding-window attention

Let `w = windowTokens`.

```text
normalizedAttentionWork = cWindow × n × min(n, w)
```

For `n >> w`, this is approximately linear in `n` for fixed `w`.

### Block-sparse/global attention

A simple educational proxy:

```text
normalizedAttentionWork =
  cSparse × (n × localWindow + n × globalTokenCount)
```

### Linear-attention/state-space proxy

```text
normalizedAttentionWork = cLinear × n
```

The UI must state that quality, hardware support, and architecture compatibility are not captured.

### Bounded retrieval strategy

Let `k` be retrieved chunks and `s` be chunk size.

```text
modelContextTokens =
  basePromptTokens + k × s
```

Query-time model work can remain approximately bounded as corpus size grows, while indexing and retrieval cost grow separately.

## 7. Prefill latency

The simple calibrated model:

```text
prefillLatencySeconds =
  totalInputTokens / effectivePrefillTokensPerSecond
```

Effective prefill speed should decline with normalized attention pressure and increase with batch efficiency.

One bounded proxy:

```text
contextPressure =
  normalizedAttentionWork(n)
  / normalizedAttentionWork(referenceContext)

effectivePrefillTPS =
  basePrefillTPS
  × prefillBatchEfficiency(batchSize)
  / max(contextPressure^prefillPressureExponent, epsilon)
```

Prefer calibration over claiming physical exactness.

## 8. Decode latency

Output is generated sequentially.

```text
effectiveDecodeTPS =
  baseDecodeTPS
  × decodeBatchEfficiency(batchSize)
  / parameterPenalty
  / liveContextPenalty
  / communicationPenalty
```

Suggested normalized penalties:

```text
parameterPenalty =
  (activeParameters / referenceActiveParameters)^parameterExponent
```

```text
liveContextPenalty =
  1 + decodeContextAlpha × averageLiveContextTokens
```

```text
decodeLatencySeconds =
  outputTokens / effectiveDecodeTPS
```

The default `decodeContextAlpha` must be synthetic and visible.

## 9. Batch efficiency

Use a saturating curve:

```text
batchEfficiency(b) =
  1 + gain × (1 - exp(-(b - 1) / scale))
```

This prevents unbounded throughput.

Apply memory and queue penalties separately.

## 10. Throughput

```text
requestServiceTime =
  prefillLatency + decodeLatency + toolCriticalPathLatency

requestThroughputWithoutQueue =
  activeBatchSize / requestServiceTime
```

Or derive token throughput:

```text
tokenThroughput =
  effectivePrefillTPS + effectiveDecodeTPS × activeDecodeSequences
```

The app may show both, but units must be explicit.

## 11. Queueing

Use a deliberately simplified load model unless implementing a queue simulator.

```text
rho = incomingRPS / maxServiceRPS
```

When `rho >= 1`, the system is unstable.

A simple nonlinear penalty:

```text
queueMultiplier = 1 / max(1 - rho, 0.02)
```

Suggested percentile proxies:

```text
p50 = serviceLatency × (1 + 0.15 × queueMultiplier)
p95 = serviceLatency × (1 + 0.65 × queueMultiplier)
p99 = serviceLatency × (1 + 1.20 × queueMultiplier)
```

These are pedagogical, not queueing-theory guarantees. Label them as estimates.

A stronger implementation may add an optional M/M/c or discrete-event simulation mode.

## 12. Expected agent steps

If each step independently terminates with probability `p`, capped by `maxSteps`:

```text
expectedSteps =
  Σ from i=1 to maxSteps of P(step i occurs)
```

With continuation probability `q = 1 - p`:

```text
expectedSteps =
  Σ from i=1 to maxSteps of q^(i-1)
```

Expected tool calls:

```text
expectedToolCalls =
  min(toolCallsPerStep × expectedSteps, maxToolCalls)
```

Expected tool-result tokens:

```text
expectedToolResultTokens =
  expectedToolCalls × averageToolResultTokens
```

These tokens must be added to subsequent input context if the workflow preserves them.

## 13. Retries and fallback routing

For a two-stage route:

```text
expectedCost =
  costSmall
  + probabilitySmallFails × costLarge
```

For three stages:

```text
expectedCost =
  costSmall
  + pSmallFail × costMedium
  + pSmallFail × pMediumFail × costLarge
```

Expected success:

```text
successProbability =
  1 - product(all stage failure probabilities)
```

```text
costPerSuccessfulTask =
  expectedCost / max(successProbability, epsilon)
```

## 14. Worst-case cost envelope

Use hard request budgets:

```text
worstCaseCost =
  maxFreshInputTokens × inputPrice
  + maxCachedInputTokens × cachedPrice
  + maxOutputTokens × outputPrice
  + maxToolCalls × toolCost
  + maxRetries × retryCostUpperBound
```

For self-hosted systems:

```text
worstCaseGpuCost =
  maxRequestDurationSeconds
  × numGpusAllocated
  × gpuHourlyPrice / 3600
  / allocationUtilization
```

The app must show expected and worst-case cost side by side.

## 15. Self-hosted cost allocation

```text
occupiedGpuCost =
  gpuSeconds
  × numGpusAllocated
  × gpuHourlyPrice / 3600
```

To allocate idle capacity:

```text
allocatedGpuCost =
  occupiedGpuCost / max(realizedUtilization, minimumUtilization)
```

Add optional CPU, storage, retrieval, networking, and engineering amortization.

## 16. Quality proxy

Do not call this accuracy.

A simple retrieved-context proxy may be:

```text
qualityProxy =
  baseQuality
  + retrievalGain × (1 - exp(-chunks / chunkScale))
  - overloadPenalty × max(0, chunks - usefulChunkThreshold)^2
```

Label as `proxy`. The user should be able to disable it.

## 17. Cost predictability score

Avoid a mysterious aggregate score. Prefer direct outputs:

- expected cost;
- worst-case cost;
- ratio of worst-case to expected;
- probability of budget violation;
- p95 latency;
- utilization headroom.

If a score is added, show its formula and component weights.

## 18. Calibration

Support three modes:

1. **Illustrative:** synthetic defaults.
2. **Preset:** curated assumptions for a generic deployment class.
3. **Calibrated:** user enters observed measurements.

Calibration inputs:

- measured prefill TPS at a reference context and batch;
- measured decode TPS at a reference context and batch;
- model memory observed;
- KV memory observed or architecture metadata;
- p50/p95 latency under one or more loads;
- GPU cost;
- external tool latency/cost.

Never silently mix calibrated and synthetic values.
