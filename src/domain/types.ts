// Pure domain types. No React imports anywhere in src/domain.

export type Precision = "fp32" | "fp16" | "bf16" | "fp8" | "int8" | "int4";

export type ArchitectureType = "dense" | "moe";

export type AttentionMode =
  | "full"
  | "flash-full"
  | "sliding-window"
  | "block-sparse"
  | "linear-proxy";

export type PricingMode = "provider-api" | "self-hosted" | "compare";

export type CalibrationMode = "illustrative" | "preset" | "calibrated";

export type DegradationPolicy =
  | "reject"
  | "reduce-context"
  | "reduce-output"
  | "reduce-tools"
  | "route-batch";

export interface RequestShape {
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

export interface ModelConfig {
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

export interface ServingConfig {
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

export interface AgentConfig {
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

export interface RetrievalConfig {
  enabled: boolean;
  corpusTokens: number;
  retrievalCalls: number;
  retrievalLatencyMs: number;
  retrievalCostPerCall: number;
  rerankerLatencyMs: number;
  rerankerCostPerCall: number;
  qualityProxyEnabled: boolean;
}

export interface PricingConfig {
  mode: PricingMode;
  freshInputPricePerMTok: number;
  cachedInputPricePerMTok: number;
  outputPricePerMTok: number;
  providerBatchDiscount: number;
  cpuStorageNetworkCostPerRequest: number;
}

export interface RequestBudgets {
  maxInputTokens: number;
  maxOutputTokens: number;
  maxToolCalls: number;
  maxRetries: number;
  maxLatencyMs: number;
  maxCostDollars: number;
  degradationPolicy: DegradationPolicy;
}

export interface CalibrationData {
  referenceContextTokens?: number;
  referenceBatchSize?: number;
  observedPrefillTokensPerSecond?: number;
  observedDecodeTokensPerSecond?: number;
  notes?: string;
}

export interface Scenario {
  schemaVersion: 1;
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  mode: CalibrationMode;
  request: RequestShape;
  model: ModelConfig;
  serving: ServingConfig;
  agent: AgentConfig;
  retrieval: RetrievalConfig;
  pricing: PricingConfig;
  budgets: RequestBudgets;
  calibration?: CalibrationData;
}

export interface TokenMetrics {
  totalInputTokens: number;
  cachedInputTokens: number;
  freshInputTokens: number;
  retrievedTokens: number;
  expectedToolCalls: number;
  expectedToolResultTokens: number;
  expectedSteps: number;
  expectedRetries: number;
}

export interface MemoryMetrics {
  weightMemoryGB: number;
  residentModelMemoryGB: number;
  kvBytesPerToken: number;
  kvMemoryPerRequestGB: number;
  totalKvMemoryGB: number;
  totalMemoryGB: number;
  totalGpuMemoryGB: number;
  memoryHeadroomGB: number;
  memoryUtilization: number;
  maxConcurrencyByMemory: number;
  isOom: boolean;
}

export interface LatencyMetrics {
  effectivePrefillTps: number;
  effectiveDecodeTps: number;
  prefillLatencyMs: number;
  decodeLatencyMs: number;
  retrievalLatencyMs: number;
  toolLatencyMs: number;
  serviceLatencyMs: number;
  maxServiceRequestsPerSecond: number;
  offeredLoad: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  p99LatencyMs: number;
  isQueueUnstable: boolean;
}

export interface ThroughputMetrics {
  rawThroughputRps: number;
  effectiveThroughputRps: number;
  tokenThroughput: number;
}

export interface CostMetrics {
  apiInputCostDollars: number;
  apiCachedCostDollars: number;
  apiOutputCostDollars: number;
  apiCostDollars: number;
  selfHostedCostDollars: number;
  expectedCostDollars: number;
  worstCaseCostDollars: number;
  worstCaseToExpectedRatio: number;
  cacheSavingsDollars: number;
  successProbability: number;
  costPerSuccessfulTaskDollars: number;
}

export interface BudgetViolation {
  field: string;
  label: string;
  current: number;
  limit: number;
  unit: string;
}

export interface BudgetMetrics {
  violations: BudgetViolation[];
  worstCaseInputTokens: number;
  worstCaseOutputTokens: number;
  recommendedAction: string;
}

export interface DerivedMetrics {
  tokens: TokenMetrics;
  memory: MemoryMetrics;
  latency: LatencyMetrics;
  throughput: ThroughputMetrics;
  cost: CostMetrics;
  budgets: BudgetMetrics;
  qualityProxy: number | null;
}

export interface PresetDefinition {
  id: string;
  name: string;
  description: string;
  scenario: Omit<Scenario, "createdAt" | "updatedAt">;
}
