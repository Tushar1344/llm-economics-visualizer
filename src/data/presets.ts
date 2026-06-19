// Preset scenarios. The first four mirror specs/presets.json; the remainder
// are journey-driven variants (bounded memory, interactive, offline batch,
// document Q&A) referenced by docs/02-user-journeys.md.
//
// Synthetic, illustrative defaults — NOT vendor benchmarks.

import type { PresetDefinition, Scenario } from "../domain/types";

export const PRESET_DEFINITIONS: PresetDefinition[] = [
  {
    "id": "conversational-assistant",
    "name": "Conversational assistant",
    "description": "Short interactive chat with bounded history.",
    "scenario": {
      "schemaVersion": 1,
      "id": "preset-conversation",
      "name": "Conversational assistant",
      "mode": "preset",
      "request": {
        "systemTokens": 1200,
        "userPromptTokens": 600,
        "historyTokens": 4000,
        "retrievedChunks": 0,
        "retrievedChunkTokens": 800,
        "toolSchemaTokens": 0,
        "averageToolResultTokens": 0,
        "outputTokens": 700,
        "cacheHitRate": 0.55
      },
      "model": {
        "architecture": "dense",
        "totalParametersB": 8,
        "activeParametersB": 8,
        "layers": 32,
        "hiddenSize": 4096,
        "attentionHeads": 32,
        "kvHeads": 8,
        "headDim": 128,
        "weightPrecision": "fp16",
        "kvPrecision": "fp16",
        "attentionMode": "flash-full",
        "attentionWindowTokens": 8192,
        "globalTokens": 64
      },
      "serving": {
        "numGpus": 1,
        "memoryPerGpuGB": 48,
        "reservedMemoryGB": 6,
        "gpuHourlyPrice": 2.5,
        "basePrefillTokensPerSecond": 9000,
        "baseDecodeTokensPerSecond": 120,
        "batchSize": 8,
        "activeSequences": 8,
        "incomingRequestsPerSecond": 0.7,
        "realizedUtilization": 0.65,
        "kvAllocationOverhead": 1.12,
        "communicationPenalty": 1
      },
      "agent": {
        "enabled": false,
        "maxSteps": 1,
        "toolCallsPerStep": 0,
        "stepTerminationProbability": 1,
        "maxToolCalls": 0,
        "toolLatencyMs": 0,
        "toolCostPerCall": 0,
        "retryProbability": 0.06,
        "maxRetries": 1
      },
      "retrieval": {
        "enabled": false,
        "corpusTokens": 0,
        "retrievalCalls": 0,
        "retrievalLatencyMs": 0,
        "retrievalCostPerCall": 0,
        "rerankerLatencyMs": 0,
        "rerankerCostPerCall": 0,
        "qualityProxyEnabled": false
      },
      "pricing": {
        "mode": "compare",
        "freshInputPricePerMTok": 1,
        "cachedInputPricePerMTok": 0.25,
        "outputPricePerMTok": 4,
        "providerBatchDiscount": 0,
        "cpuStorageNetworkCostPerRequest": 0.0003
      },
      "budgets": {
        "maxInputTokens": 12000,
        "maxOutputTokens": 1200,
        "maxToolCalls": 0,
        "maxRetries": 1,
        "maxLatencyMs": 12000,
        "maxCostDollars": 0.05,
        "degradationPolicy": "reduce-context"
      }
    }
  },
  {
    "id": "bounded-memory",
    "name": "Bounded memory strategy",
    "description": "Conversational assistant with a capped context window (rolling summary + last-N turns) even as the conversation archive grows.",
    "scenario": {
      "schemaVersion": 1,
      "id": "preset-bounded-memory",
      "name": "Bounded memory strategy",
      "mode": "preset",
      "request": {
        "systemTokens": 1200,
        "userPromptTokens": 600,
        "historyTokens": 6000,
        "retrievedChunks": 0,
        "retrievedChunkTokens": 800,
        "toolSchemaTokens": 0,
        "averageToolResultTokens": 0,
        "outputTokens": 700,
        "cacheHitRate": 0.78
      },
      "model": {
        "architecture": "dense",
        "totalParametersB": 8,
        "activeParametersB": 8,
        "layers": 32,
        "hiddenSize": 4096,
        "attentionHeads": 32,
        "kvHeads": 8,
        "headDim": 128,
        "weightPrecision": "fp16",
        "kvPrecision": "fp16",
        "attentionMode": "flash-full",
        "attentionWindowTokens": 8192,
        "globalTokens": 64
      },
      "serving": {
        "numGpus": 1,
        "memoryPerGpuGB": 48,
        "reservedMemoryGB": 6,
        "gpuHourlyPrice": 2.5,
        "basePrefillTokensPerSecond": 9000,
        "baseDecodeTokensPerSecond": 120,
        "batchSize": 8,
        "activeSequences": 8,
        "incomingRequestsPerSecond": 0.7,
        "realizedUtilization": 0.65,
        "kvAllocationOverhead": 1.12,
        "communicationPenalty": 1
      },
      "agent": {
        "enabled": false,
        "maxSteps": 1,
        "toolCallsPerStep": 0,
        "stepTerminationProbability": 1,
        "maxToolCalls": 0,
        "toolLatencyMs": 0,
        "toolCostPerCall": 0,
        "retryProbability": 0.06,
        "maxRetries": 1
      },
      "retrieval": {
        "enabled": false,
        "corpusTokens": 0,
        "retrievalCalls": 0,
        "retrievalLatencyMs": 0,
        "retrievalCostPerCall": 0,
        "rerankerLatencyMs": 0,
        "rerankerCostPerCall": 0,
        "qualityProxyEnabled": false
      },
      "pricing": {
        "mode": "compare",
        "freshInputPricePerMTok": 1,
        "cachedInputPricePerMTok": 0.25,
        "outputPricePerMTok": 4,
        "providerBatchDiscount": 0,
        "cpuStorageNetworkCostPerRequest": 0.0003
      },
      "budgets": {
        "maxInputTokens": 12000,
        "maxOutputTokens": 1200,
        "maxToolCalls": 0,
        "maxRetries": 1,
        "maxLatencyMs": 12000,
        "maxCostDollars": 0.05,
        "degradationPolicy": "reduce-context"
      }
    }
  },
  {
    "id": "interactive-api",
    "name": "Interactive API",
    "description": "Latency-sensitive single-tenant API traffic with a tight SLA.",
    "scenario": {
      "schemaVersion": 1,
      "id": "preset-interactive",
      "name": "Interactive API",
      "mode": "preset",
      "request": {
        "systemTokens": 1200,
        "userPromptTokens": 600,
        "historyTokens": 2000,
        "retrievedChunks": 0,
        "retrievedChunkTokens": 800,
        "toolSchemaTokens": 0,
        "averageToolResultTokens": 0,
        "outputTokens": 700,
        "cacheHitRate": 0.55
      },
      "model": {
        "architecture": "dense",
        "totalParametersB": 8,
        "activeParametersB": 8,
        "layers": 32,
        "hiddenSize": 4096,
        "attentionHeads": 32,
        "kvHeads": 8,
        "headDim": 128,
        "weightPrecision": "fp16",
        "kvPrecision": "fp16",
        "attentionMode": "flash-full",
        "attentionWindowTokens": 8192,
        "globalTokens": 64
      },
      "serving": {
        "numGpus": 1,
        "memoryPerGpuGB": 48,
        "reservedMemoryGB": 6,
        "gpuHourlyPrice": 2.5,
        "basePrefillTokensPerSecond": 9000,
        "baseDecodeTokensPerSecond": 120,
        "batchSize": 1,
        "activeSequences": 1,
        "incomingRequestsPerSecond": 1.5,
        "realizedUtilization": 0.65,
        "kvAllocationOverhead": 1.12,
        "communicationPenalty": 1
      },
      "agent": {
        "enabled": false,
        "maxSteps": 1,
        "toolCallsPerStep": 0,
        "stepTerminationProbability": 1,
        "maxToolCalls": 0,
        "toolLatencyMs": 0,
        "toolCostPerCall": 0,
        "retryProbability": 0.06,
        "maxRetries": 1
      },
      "retrieval": {
        "enabled": false,
        "corpusTokens": 0,
        "retrievalCalls": 0,
        "retrievalLatencyMs": 0,
        "retrievalCostPerCall": 0,
        "rerankerLatencyMs": 0,
        "rerankerCostPerCall": 0,
        "qualityProxyEnabled": false
      },
      "pricing": {
        "mode": "compare",
        "freshInputPricePerMTok": 1,
        "cachedInputPricePerMTok": 0.25,
        "outputPricePerMTok": 4,
        "providerBatchDiscount": 0,
        "cpuStorageNetworkCostPerRequest": 0.0003
      },
      "budgets": {
        "maxInputTokens": 12000,
        "maxOutputTokens": 1200,
        "maxToolCalls": 0,
        "maxRetries": 1,
        "maxLatencyMs": 4000,
        "maxCostDollars": 0.05,
        "degradationPolicy": "reduce-context"
      }
    }
  },
  {
    "id": "offline-batch",
    "name": "Offline batch",
    "description": "Throughput-first offline job with a relaxed latency SLA, large batches acceptable.",
    "scenario": {
      "schemaVersion": 1,
      "id": "preset-offline-batch",
      "name": "Offline batch",
      "mode": "preset",
      "request": {
        "systemTokens": 1200,
        "userPromptTokens": 600,
        "historyTokens": 2000,
        "retrievedChunks": 0,
        "retrievedChunkTokens": 800,
        "toolSchemaTokens": 0,
        "averageToolResultTokens": 0,
        "outputTokens": 700,
        "cacheHitRate": 0.55
      },
      "model": {
        "architecture": "dense",
        "totalParametersB": 8,
        "activeParametersB": 8,
        "layers": 32,
        "hiddenSize": 4096,
        "attentionHeads": 32,
        "kvHeads": 8,
        "headDim": 128,
        "weightPrecision": "fp16",
        "kvPrecision": "fp16",
        "attentionMode": "flash-full",
        "attentionWindowTokens": 8192,
        "globalTokens": 64
      },
      "serving": {
        "numGpus": 1,
        "memoryPerGpuGB": 48,
        "reservedMemoryGB": 6,
        "gpuHourlyPrice": 2.5,
        "basePrefillTokensPerSecond": 9000,
        "baseDecodeTokensPerSecond": 120,
        "batchSize": 32,
        "activeSequences": 32,
        "incomingRequestsPerSecond": 4,
        "realizedUtilization": 0.85,
        "kvAllocationOverhead": 1.12,
        "communicationPenalty": 1
      },
      "agent": {
        "enabled": false,
        "maxSteps": 1,
        "toolCallsPerStep": 0,
        "stepTerminationProbability": 1,
        "maxToolCalls": 0,
        "toolLatencyMs": 0,
        "toolCostPerCall": 0,
        "retryProbability": 0.06,
        "maxRetries": 1
      },
      "retrieval": {
        "enabled": false,
        "corpusTokens": 0,
        "retrievalCalls": 0,
        "retrievalLatencyMs": 0,
        "retrievalCostPerCall": 0,
        "rerankerLatencyMs": 0,
        "rerankerCostPerCall": 0,
        "qualityProxyEnabled": false
      },
      "pricing": {
        "mode": "compare",
        "freshInputPricePerMTok": 1,
        "cachedInputPricePerMTok": 0.25,
        "outputPricePerMTok": 4,
        "providerBatchDiscount": 0.5,
        "cpuStorageNetworkCostPerRequest": 0.0003
      },
      "budgets": {
        "maxInputTokens": 12000,
        "maxOutputTokens": 1200,
        "maxToolCalls": 0,
        "maxRetries": 1,
        "maxLatencyMs": 120000,
        "maxCostDollars": 0.05,
        "degradationPolicy": "reduce-context"
      }
    }
  },
  {
    "id": "enterprise-rag",
    "name": "Enterprise RAG",
    "description": "Bounded top-k retrieval over a large corpus.",
    "scenario": {
      "schemaVersion": 1,
      "id": "preset-rag",
      "name": "Enterprise RAG",
      "mode": "preset",
      "request": {
        "systemTokens": 1800,
        "userPromptTokens": 700,
        "historyTokens": 1200,
        "retrievedChunks": 8,
        "retrievedChunkTokens": 700,
        "toolSchemaTokens": 300,
        "averageToolResultTokens": 0,
        "outputTokens": 1000,
        "cacheHitRate": 0.45
      },
      "model": {
        "architecture": "dense",
        "totalParametersB": 32,
        "activeParametersB": 32,
        "layers": 60,
        "hiddenSize": 6656,
        "attentionHeads": 52,
        "kvHeads": 8,
        "headDim": 128,
        "weightPrecision": "int8",
        "kvPrecision": "fp8",
        "attentionMode": "flash-full",
        "attentionWindowTokens": 16384,
        "globalTokens": 64
      },
      "serving": {
        "numGpus": 2,
        "memoryPerGpuGB": 80,
        "reservedMemoryGB": 16,
        "gpuHourlyPrice": 3.8,
        "basePrefillTokensPerSecond": 6500,
        "baseDecodeTokensPerSecond": 70,
        "batchSize": 12,
        "activeSequences": 12,
        "incomingRequestsPerSecond": 0.35,
        "realizedUtilization": 0.72,
        "kvAllocationOverhead": 1.1,
        "communicationPenalty": 1.12
      },
      "agent": {
        "enabled": false,
        "maxSteps": 1,
        "toolCallsPerStep": 0,
        "stepTerminationProbability": 1,
        "maxToolCalls": 0,
        "toolLatencyMs": 0,
        "toolCostPerCall": 0,
        "retryProbability": 0.08,
        "maxRetries": 1
      },
      "retrieval": {
        "enabled": true,
        "corpusTokens": 500000000,
        "retrievalCalls": 1,
        "retrievalLatencyMs": 70,
        "retrievalCostPerCall": 0.0008,
        "rerankerLatencyMs": 45,
        "rerankerCostPerCall": 0.0006,
        "qualityProxyEnabled": true
      },
      "pricing": {
        "mode": "compare",
        "freshInputPricePerMTok": 2,
        "cachedInputPricePerMTok": 0.4,
        "outputPricePerMTok": 8,
        "providerBatchDiscount": 0,
        "cpuStorageNetworkCostPerRequest": 0.001
      },
      "budgets": {
        "maxInputTokens": 20000,
        "maxOutputTokens": 1800,
        "maxToolCalls": 0,
        "maxRetries": 1,
        "maxLatencyMs": 20000,
        "maxCostDollars": 0.15,
        "degradationPolicy": "reduce-context"
      }
    }
  },
  {
    "id": "document-qa",
    "name": "Document Q&A",
    "description": "Fixed document context with variable answer length.",
    "scenario": {
      "schemaVersion": 1,
      "id": "preset-docqa",
      "name": "Document Q&A",
      "mode": "preset",
      "request": {
        "systemTokens": 1800,
        "userPromptTokens": 700,
        "historyTokens": 1200,
        "retrievedChunks": 8,
        "retrievedChunkTokens": 700,
        "toolSchemaTokens": 300,
        "averageToolResultTokens": 0,
        "outputTokens": 256,
        "cacheHitRate": 0.45
      },
      "model": {
        "architecture": "dense",
        "totalParametersB": 32,
        "activeParametersB": 32,
        "layers": 60,
        "hiddenSize": 6656,
        "attentionHeads": 52,
        "kvHeads": 8,
        "headDim": 128,
        "weightPrecision": "int8",
        "kvPrecision": "fp8",
        "attentionMode": "flash-full",
        "attentionWindowTokens": 16384,
        "globalTokens": 64
      },
      "serving": {
        "numGpus": 2,
        "memoryPerGpuGB": 80,
        "reservedMemoryGB": 16,
        "gpuHourlyPrice": 3.8,
        "basePrefillTokensPerSecond": 6500,
        "baseDecodeTokensPerSecond": 70,
        "batchSize": 12,
        "activeSequences": 12,
        "incomingRequestsPerSecond": 0.35,
        "realizedUtilization": 0.72,
        "kvAllocationOverhead": 1.1,
        "communicationPenalty": 1.12
      },
      "agent": {
        "enabled": false,
        "maxSteps": 1,
        "toolCallsPerStep": 0,
        "stepTerminationProbability": 1,
        "maxToolCalls": 0,
        "toolLatencyMs": 0,
        "toolCostPerCall": 0,
        "retryProbability": 0.08,
        "maxRetries": 1
      },
      "retrieval": {
        "enabled": true,
        "corpusTokens": 500000000,
        "retrievalCalls": 1,
        "retrievalLatencyMs": 70,
        "retrievalCostPerCall": 0.0008,
        "rerankerLatencyMs": 45,
        "rerankerCostPerCall": 0.0006,
        "qualityProxyEnabled": true
      },
      "pricing": {
        "mode": "compare",
        "freshInputPricePerMTok": 2,
        "cachedInputPricePerMTok": 0.4,
        "outputPricePerMTok": 8,
        "providerBatchDiscount": 0,
        "cpuStorageNetworkCostPerRequest": 0.001
      },
      "budgets": {
        "maxInputTokens": 20000,
        "maxOutputTokens": 1800,
        "maxToolCalls": 0,
        "maxRetries": 1,
        "maxLatencyMs": 20000,
        "maxCostDollars": 0.15,
        "degradationPolicy": "reduce-context"
      }
    }
  },
  {
    "id": "research-agent",
    "name": "Tool-using research agent",
    "description": "Multi-step workflow with bounded tools and retries.",
    "scenario": {
      "schemaVersion": 1,
      "id": "preset-agent",
      "name": "Tool-using research agent",
      "mode": "preset",
      "request": {
        "systemTokens": 2500,
        "userPromptTokens": 900,
        "historyTokens": 1600,
        "retrievedChunks": 4,
        "retrievedChunkTokens": 600,
        "toolSchemaTokens": 1800,
        "averageToolResultTokens": 900,
        "outputTokens": 1800,
        "cacheHitRate": 0.65
      },
      "model": {
        "architecture": "moe",
        "totalParametersB": 46.7,
        "activeParametersB": 12.9,
        "layers": 32,
        "hiddenSize": 4096,
        "attentionHeads": 32,
        "kvHeads": 8,
        "headDim": 128,
        "weightPrecision": "int8",
        "kvPrecision": "fp8",
        "attentionMode": "sliding-window",
        "attentionWindowTokens": 32768,
        "globalTokens": 128
      },
      "serving": {
        "numGpus": 2,
        "memoryPerGpuGB": 80,
        "reservedMemoryGB": 18,
        "gpuHourlyPrice": 4.2,
        "basePrefillTokensPerSecond": 7200,
        "baseDecodeTokensPerSecond": 82,
        "batchSize": 6,
        "activeSequences": 6,
        "incomingRequestsPerSecond": 0.08,
        "realizedUtilization": 0.58,
        "kvAllocationOverhead": 1.12,
        "communicationPenalty": 1.18
      },
      "agent": {
        "enabled": true,
        "maxSteps": 6,
        "toolCallsPerStep": 1,
        "stepTerminationProbability": 0.28,
        "maxToolCalls": 6,
        "toolLatencyMs": 900,
        "toolCostPerCall": 0.004,
        "retryProbability": 0.15,
        "maxRetries": 1
      },
      "retrieval": {
        "enabled": true,
        "corpusTokens": 100000000,
        "retrievalCalls": 1,
        "retrievalLatencyMs": 100,
        "retrievalCostPerCall": 0.001,
        "rerankerLatencyMs": 80,
        "rerankerCostPerCall": 0.001,
        "qualityProxyEnabled": true
      },
      "pricing": {
        "mode": "compare",
        "freshInputPricePerMTok": 3,
        "cachedInputPricePerMTok": 0.5,
        "outputPricePerMTok": 12,
        "providerBatchDiscount": 0,
        "cpuStorageNetworkCostPerRequest": 0.002
      },
      "budgets": {
        "maxInputTokens": 40000,
        "maxOutputTokens": 3000,
        "maxToolCalls": 6,
        "maxRetries": 1,
        "maxLatencyMs": 60000,
        "maxCostDollars": 0.6,
        "degradationPolicy": "reduce-tools"
      }
    }
  },
  {
    "id": "long-context-analysis",
    "name": "Long-context analysis",
    "description": "Large prompt illustrating prefill and KV pressure.",
    "scenario": {
      "schemaVersion": 1,
      "id": "preset-long",
      "name": "Long-context analysis",
      "mode": "preset",
      "request": {
        "systemTokens": 2000,
        "userPromptTokens": 1000,
        "historyTokens": 0,
        "retrievedChunks": 40,
        "retrievedChunkTokens": 2400,
        "toolSchemaTokens": 0,
        "averageToolResultTokens": 0,
        "outputTokens": 1800,
        "cacheHitRate": 0.1
      },
      "model": {
        "architecture": "dense",
        "totalParametersB": 70,
        "activeParametersB": 70,
        "layers": 80,
        "hiddenSize": 8192,
        "attentionHeads": 64,
        "kvHeads": 8,
        "headDim": 128,
        "weightPrecision": "int8",
        "kvPrecision": "fp8",
        "attentionMode": "flash-full",
        "attentionWindowTokens": 32768,
        "globalTokens": 128
      },
      "serving": {
        "numGpus": 4,
        "memoryPerGpuGB": 80,
        "reservedMemoryGB": 32,
        "gpuHourlyPrice": 4.5,
        "basePrefillTokensPerSecond": 4500,
        "baseDecodeTokensPerSecond": 38,
        "batchSize": 2,
        "activeSequences": 2,
        "incomingRequestsPerSecond": 0.015,
        "realizedUtilization": 0.52,
        "kvAllocationOverhead": 1.15,
        "communicationPenalty": 1.25
      },
      "agent": {
        "enabled": false,
        "maxSteps": 1,
        "toolCallsPerStep": 0,
        "stepTerminationProbability": 1,
        "maxToolCalls": 0,
        "toolLatencyMs": 0,
        "toolCostPerCall": 0,
        "retryProbability": 0.1,
        "maxRetries": 1
      },
      "retrieval": {
        "enabled": true,
        "corpusTokens": 1000000000,
        "retrievalCalls": 1,
        "retrievalLatencyMs": 130,
        "retrievalCostPerCall": 0.002,
        "rerankerLatencyMs": 100,
        "rerankerCostPerCall": 0.002,
        "qualityProxyEnabled": true
      },
      "pricing": {
        "mode": "compare",
        "freshInputPricePerMTok": 5,
        "cachedInputPricePerMTok": 1,
        "outputPricePerMTok": 15,
        "providerBatchDiscount": 0,
        "cpuStorageNetworkCostPerRequest": 0.004
      },
      "budgets": {
        "maxInputTokens": 128000,
        "maxOutputTokens": 2500,
        "maxToolCalls": 0,
        "maxRetries": 1,
        "maxLatencyMs": 90000,
        "maxCostDollars": 1.2,
        "degradationPolicy": "route-batch"
      }
    }
  }
];

const STAMP = "2026-01-01T00:00:00.000Z";

/** Materialise a preset into a full Scenario with timestamps. */
export function instantiatePreset(id: string): Scenario {
  const def = PRESET_DEFINITIONS.find((p) => p.id === id) ?? PRESET_DEFINITIONS[0];
  return {
    ...def.scenario,
    createdAt: STAMP,
    updatedAt: STAMP,
  } as Scenario;
}

export const PRESETS = PRESET_DEFINITIONS;
