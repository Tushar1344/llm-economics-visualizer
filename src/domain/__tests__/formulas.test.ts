import { describe, expect, it } from "vitest";
import {
  BYTES_PER_ELEMENT,
  costMetrics,
  deriveMetrics,
  expectedCappedGeometricSteps,
  latencyMetrics,
  memoryMetrics,
  normalizedAttentionWork,
  tokenMetrics,
  weightMemoryGB,
} from "../formulas";
import { validateScenario } from "../validation";
import { instantiatePreset, PRESETS } from "../../data/presets";
import type { ModelConfig, Precision, Scenario } from "../types";
import testVectors from "./test-vectors.json";

function baseModel(
  totalParametersB: number,
  precision: Precision,
): ModelConfig {
  return {
    architecture: "dense",
    totalParametersB,
    activeParametersB: totalParametersB,
    layers: 32,
    hiddenSize: 4096,
    attentionHeads: 32,
    kvHeads: 8,
    headDim: 128,
    weightPrecision: precision,
    kvPrecision: precision,
    attentionMode: "full",
    attentionWindowTokens: 4096,
    globalTokens: 64,
  };
}

const conversation = instantiatePreset("conversational-assistant");

describe("test vectors: weight memory", () => {
  for (const v of testVectors.weightMemory) {
    it(`${v.name} -> ${v.expectedGB} GB`, () => {
      expect(weightMemoryGB(baseModel(v.totalParametersB, v.precision as Precision))).toBeCloseTo(
        v.expectedGB,
        6,
      );
    });
  }
});

describe("test vectors: expected steps", () => {
  for (const v of testVectors.expectedSteps) {
    it(`p=${v.terminationProbability} max=${v.maxSteps} -> ${v.expected}`, () => {
      expect(
        expectedCappedGeometricSteps(v.terminationProbability, v.maxSteps),
      ).toBeCloseTo(v.expected, 6);
    });
  }
});

describe("test vectors: attention work", () => {
  for (const v of testVectors.attentionWork) {
    it(`${v.mode} n=${v.n} -> ${v.expected}`, () => {
      expect(
        normalizedAttentionWork(v.mode as never, v.n, {
          windowTokens: v.windowTokens,
          globalTokens: v.globalTokens,
        }),
      ).toBeCloseTo(v.expected, 4);
    });
  }
});

describe("bytes per element", () => {
  it("matches the documented precision table", () => {
    expect(BYTES_PER_ELEMENT).toEqual({
      fp32: 4,
      fp16: 2,
      bf16: 2,
      fp8: 1,
      int8: 1,
      int4: 0.5,
    });
  });
});

describe("token accounting", () => {
  it("cached + fresh == total", () => {
    const t = tokenMetrics(conversation);
    expect(t.cachedInputTokens + t.freshInputTokens).toBeCloseTo(
      t.totalInputTokens,
      6,
    );
  });

  it("cache hit rate is clamped to [0,1]", () => {
    const s: Scenario = {
      ...conversation,
      request: { ...conversation.request, cacheHitRate: 5 },
    };
    const t = tokenMetrics(s);
    expect(t.cachedInputTokens).toBeCloseTo(t.totalInputTokens, 6);
    expect(t.freshInputTokens).toBeCloseTo(0, 6);
  });
});

describe("core invariants", () => {
  it("worst-case cost >= expected cost", () => {
    for (const preset of PRESETS) {
      const c = costMetrics(instantiatePreset(preset.id));
      expect(c.worstCaseCostDollars).toBeGreaterThanOrEqual(
        c.expectedCostDollars - 1e-9,
      );
    }
  });

  it("cost per successful task >= expected cost (success <= 1)", () => {
    for (const preset of PRESETS) {
      const c = costMetrics(instantiatePreset(preset.id));
      expect(c.costPerSuccessfulTaskDollars).toBeGreaterThanOrEqual(
        c.expectedCostDollars - 1e-9,
      );
    }
  });

  it("increasing output tokens does not decrease decode latency", () => {
    const lo = latencyMetrics({
      ...conversation,
      request: { ...conversation.request, outputTokens: 256 },
    });
    const hi = latencyMetrics({
      ...conversation,
      request: { ...conversation.request, outputTokens: 4096 },
    });
    expect(hi.decodeLatencyMs).toBeGreaterThanOrEqual(lo.decodeLatencyMs);
  });

  it("increasing context does not decrease KV memory per request", () => {
    const lo = memoryMetrics({
      ...conversation,
      request: { ...conversation.request, historyTokens: 2000 },
    });
    const hi = memoryMetrics({
      ...conversation,
      request: { ...conversation.request, historyTokens: 64000 },
    });
    expect(hi.kvMemoryPerRequestGB).toBeGreaterThanOrEqual(
      lo.kvMemoryPerRequestGB,
    );
  });

  it("increasing total parameters does not decrease weight memory", () => {
    expect(weightMemoryGB(baseModel(70, "fp16"))).toBeGreaterThanOrEqual(
      weightMemoryGB(baseModel(7, "fp16")),
    );
  });

  it("more GPU memory does not reduce memory-feasible concurrency", () => {
    const small = memoryMetrics({
      ...conversation,
      serving: { ...conversation.serving, memoryPerGpuGB: 24 },
    });
    const big = memoryMetrics({
      ...conversation,
      serving: { ...conversation.serving, memoryPerGpuGB: 96 },
    });
    expect(big.maxConcurrencyByMemory).toBeGreaterThanOrEqual(
      small.maxConcurrencyByMemory,
    );
  });

  it("higher cache hit rate does not increase API input cost when cached is cheaper", () => {
    const lo = costMetrics({
      ...conversation,
      request: { ...conversation.request, cacheHitRate: 0.1 },
    });
    const hi = costMetrics({
      ...conversation,
      request: { ...conversation.request, cacheHitRate: 0.9 },
    });
    expect(
      hi.apiInputCostDollars + hi.apiCachedCostDollars,
    ).toBeLessThanOrEqual(
      lo.apiInputCostDollars + lo.apiCachedCostDollars + 1e-9,
    );
  });

  it("offered load >= 1 implies queue unstable", () => {
    const s: Scenario = {
      ...conversation,
      serving: { ...conversation.serving, incomingRequestsPerSecond: 1000 },
    };
    const l = latencyMetrics(s);
    expect(l.offeredLoad).toBeGreaterThanOrEqual(1);
    expect(l.isQueueUnstable).toBe(true);
  });

  it("OOM when total memory exceeds available memory", () => {
    const s: Scenario = {
      ...conversation,
      serving: {
        ...conversation.serving,
        memoryPerGpuGB: 8,
        activeSequences: 256,
      },
      request: { ...conversation.request, historyTokens: 120000 },
    };
    const m = memoryMetrics(s);
    expect(m.memoryHeadroomGB).toBeLessThan(0);
    expect(m.isOom).toBe(true);
  });
});

describe("numerical safety", () => {
  const edgeCases: Array<[string, Partial<Scenario["request"]>]> = [
    ["zero output", { outputTokens: 0 }],
    ["one-token context", { historyTokens: 0, systemTokens: 1, userPromptTokens: 0 }],
    ["cache hit zero", { cacheHitRate: 0 }],
    ["cache hit one", { cacheHitRate: 1 }],
    ["huge context", { historyTokens: 2_000_000 }],
  ];

  for (const [name, patch] of edgeCases) {
    it(`all derived metrics finite: ${name}`, () => {
      const s: Scenario = {
        ...conversation,
        request: { ...conversation.request, ...patch },
      };
      const d = deriveMetrics(s);
      const numbers = [
        d.cost.expectedCostDollars,
        d.cost.worstCaseCostDollars,
        d.latency.serviceLatencyMs,
        d.latency.p99LatencyMs,
        d.memory.kvMemoryPerRequestGB,
        d.memory.maxConcurrencyByMemory,
        d.throughput.tokenThroughput,
      ];
      for (const n of numbers) {
        expect(Number.isFinite(n)).toBe(true);
        expect(n).toBeGreaterThanOrEqual(0);
      }
    });
  }
});

describe("validation + round-trip", () => {
  it("accepts every shipped preset", () => {
    for (const preset of PRESETS) {
      const result = validateScenario(instantiatePreset(preset.id));
      expect(result.ok).toBe(true);
    }
  });

  it("rejects active > total parameters", () => {
    const s = instantiatePreset("conversational-assistant");
    const bad = { ...s, model: { ...s.model, activeParametersB: 999 } };
    const result = validateScenario(bad);
    expect(result.ok).toBe(false);
    expect(result.problems.join(" ")).toMatch(/activeParameters/);
  });

  it("rejects cache hit rate above 1", () => {
    const s = instantiatePreset("conversational-assistant");
    const bad = { ...s, request: { ...s.request, cacheHitRate: 2 } };
    expect(validateScenario(bad).ok).toBe(false);
  });

  it("export/import is lossless", () => {
    const s = instantiatePreset("research-agent");
    const json = JSON.stringify(s);
    const result = validateScenario(JSON.parse(json));
    expect(result.ok).toBe(true);
    expect(result.scenario?.model.architecture).toBe("moe");
    expect(result.scenario?.request.outputTokens).toBe(s.request.outputTokens);
  });
});
