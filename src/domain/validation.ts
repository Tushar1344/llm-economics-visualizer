// Scenario import validation + migration. Uses Zod for schema validation and
// adds domain-level invariants (active <= total params, cache 0..1, etc.).

import { z } from "zod";
import type { Scenario } from "./types";

const precision = z.enum(["fp32", "fp16", "bf16", "fp8", "int8", "int4"]);

const requestSchema = z.object({
  systemTokens: z.number().min(0),
  userPromptTokens: z.number().min(0),
  historyTokens: z.number().min(0),
  retrievedChunks: z.number().min(0),
  retrievedChunkTokens: z.number().min(0),
  toolSchemaTokens: z.number().min(0),
  averageToolResultTokens: z.number().min(0),
  outputTokens: z.number().min(0),
  cacheHitRate: z.number().min(0).max(1),
});

const modelSchema = z.object({
  architecture: z.enum(["dense", "moe"]),
  totalParametersB: z.number().positive(),
  activeParametersB: z.number().positive(),
  layers: z.number().int().min(1),
  hiddenSize: z.number().int().min(1),
  attentionHeads: z.number().int().min(1),
  kvHeads: z.number().int().min(1),
  headDim: z.number().int().min(1),
  weightPrecision: precision,
  kvPrecision: precision,
  attentionMode: z.enum([
    "full",
    "flash-full",
    "sliding-window",
    "block-sparse",
    "linear-proxy",
  ]),
  attentionWindowTokens: z.number().int().min(1),
  globalTokens: z.number().int().min(0),
});

const servingSchema = z.object({
  numGpus: z.number().min(0),
  memoryPerGpuGB: z.number().positive(),
  reservedMemoryGB: z.number().min(0),
  gpuHourlyPrice: z.number().min(0),
  basePrefillTokensPerSecond: z.number().positive(),
  baseDecodeTokensPerSecond: z.number().positive(),
  batchSize: z.number().min(1),
  activeSequences: z.number().min(0),
  incomingRequestsPerSecond: z.number().min(0),
  realizedUtilization: z.number().min(0).max(1),
  kvAllocationOverhead: z.number().min(1),
  communicationPenalty: z.number().min(1),
});

const agentSchema = z.object({
  enabled: z.boolean(),
  maxSteps: z.number().int().min(1),
  toolCallsPerStep: z.number().min(0),
  stepTerminationProbability: z.number().min(0).max(1),
  maxToolCalls: z.number().min(0),
  toolLatencyMs: z.number().min(0),
  toolCostPerCall: z.number().min(0),
  retryProbability: z.number().min(0).max(1),
  maxRetries: z.number().int().min(0),
});

const retrievalSchema = z.object({
  enabled: z.boolean(),
  corpusTokens: z.number().min(0),
  retrievalCalls: z.number().min(0),
  retrievalLatencyMs: z.number().min(0),
  retrievalCostPerCall: z.number().min(0),
  rerankerLatencyMs: z.number().min(0),
  rerankerCostPerCall: z.number().min(0),
  qualityProxyEnabled: z.boolean(),
});

const pricingSchema = z.object({
  mode: z.enum(["provider-api", "self-hosted", "compare"]),
  freshInputPricePerMTok: z.number().min(0),
  cachedInputPricePerMTok: z.number().min(0),
  outputPricePerMTok: z.number().min(0),
  providerBatchDiscount: z.number().min(0).max(0.95),
  cpuStorageNetworkCostPerRequest: z.number().min(0),
});

const budgetsSchema = z.object({
  maxInputTokens: z.number().min(0),
  maxOutputTokens: z.number().min(0),
  maxToolCalls: z.number().min(0),
  maxRetries: z.number().min(0),
  maxLatencyMs: z.number().min(0),
  maxCostDollars: z.number().min(0),
  degradationPolicy: z.enum([
    "reject",
    "reduce-context",
    "reduce-output",
    "reduce-tools",
    "route-batch",
  ]),
});

export const scenarioSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  mode: z.enum(["illustrative", "preset", "calibrated"]),
  request: requestSchema,
  model: modelSchema,
  serving: servingSchema,
  agent: agentSchema,
  retrieval: retrievalSchema,
  pricing: pricingSchema,
  budgets: budgetsSchema,
  calibration: z
    .object({
      referenceContextTokens: z.number().optional(),
      referenceBatchSize: z.number().optional(),
      observedPrefillTokensPerSecond: z.number().optional(),
      observedDecodeTokensPerSecond: z.number().optional(),
      notes: z.string().optional(),
    })
    .optional(),
});

export interface ValidationResult {
  ok: boolean;
  scenario?: Scenario;
  problems: string[];
}

/** Sanitize a display name: drop non-printable characters and clamp length. */
export function sanitizeName(name: string): string {
  const printable = Array.from(name)
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 0x20 && code !== 0x7f;
    })
    .join("");
  return printable.slice(0, 120).trim();
}

/**
 * Migrate unknown input toward the current schema. Currently only v1 exists,
 * but the seam is explicit so future migrations slot in deterministically.
 */
export function migrateScenario(input: unknown): unknown {
  if (typeof input !== "object" || input === null) return input;
  const obj = input as Record<string, unknown>;
  if (obj.schemaVersion === undefined) {
    return { ...obj, schemaVersion: 1 };
  }
  return obj;
}

export function validateScenario(input: unknown): ValidationResult {
  const migrated = migrateScenario(input);
  const parsed = scenarioSchema.safeParse(migrated);
  const problems: string[] = [];

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      problems.push(`${issue.path.join(".") || "(root)"}: ${issue.message}`);
    }
    return { ok: false, problems };
  }

  const s = parsed.data as Scenario;

  // Domain invariants beyond the structural schema.
  if (s.model.activeParametersB > s.model.totalParametersB) {
    problems.push(
      "model.activeParametersB must not exceed model.totalParametersB.",
    );
  }
  if (s.serving.numGpus * s.serving.memoryPerGpuGB <= 0) {
    problems.push("serving total GPU memory must be greater than zero.");
  }

  if (problems.length > 0) return { ok: false, problems };

  return {
    ok: true,
    scenario: { ...s, name: sanitizeName(s.name) },
    problems: [],
  };
}
