import { useStore } from "../state/store";
import {
  ControlGroup,
  NumericField,
  Segmented,
  Toggle,
} from "./primitives";
import { formatPct, formatTokens } from "../lib/format";
import type {
  ArchitectureType,
  AttentionMode,
  DegradationPolicy,
  Precision,
  PricingMode,
} from "../domain/types";

const PRECISIONS: { value: Precision; label: string }[] = [
  { value: "fp16", label: "FP16" },
  { value: "bf16", label: "BF16" },
  { value: "fp8", label: "FP8" },
  { value: "int8", label: "INT8" },
  { value: "int4", label: "INT4" },
];

export function ControlRail() {
  const { state, dispatch } = useStore();
  const s = state.currentScenario;
  const advanced = state.ui.showAdvanced;

  return (
    <aside className="control-rail" aria-label="Scenario controls">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 2px" }}>
        <span className="label-mono">Controls</span>
        <Toggle
          label="Advanced"
          checked={advanced}
          onChange={(v) => dispatch({ type: "setUi", patch: { showAdvanced: v } })}
        />
      </div>

      {/* REQUEST -------------------------------------------------------- */}
      <ControlGroup title="Request" defaultOpen>
        <NumericField label="System tokens" value={s.request.systemTokens} min={0} max={8000} step={100} unit="tok" format={formatTokens} onChange={(v) => dispatch({ type: "updateRequest", patch: { systemTokens: v } })} />
        <NumericField label="User prompt" value={s.request.userPromptTokens} min={0} max={16000} step={100} unit="tok" format={formatTokens} onChange={(v) => dispatch({ type: "updateRequest", patch: { userPromptTokens: v } })} />
        <NumericField label="History" value={s.request.historyTokens} min={0} max={256000} log unit="tok" format={formatTokens} onChange={(v) => dispatch({ type: "updateRequest", patch: { historyTokens: v } })} />
        <NumericField label="Output tokens" value={s.request.outputTokens} min={0} max={8000} step={64} unit="tok" format={formatTokens} onChange={(v) => dispatch({ type: "updateRequest", patch: { outputTokens: v } })} />
        <NumericField label="Cache hit rate" value={s.request.cacheHitRate} min={0} max={1} step={0.05} format={(v) => formatPct(v)} onChange={(v) => dispatch({ type: "updateRequest", patch: { cacheHitRate: v } })} />
        {advanced ? (
          <>
            <NumericField label="Tool schema" value={s.request.toolSchemaTokens} min={0} max={8000} step={100} unit="tok" format={formatTokens} onChange={(v) => dispatch({ type: "updateRequest", patch: { toolSchemaTokens: v } })} />
            <NumericField label="Avg tool result" value={s.request.averageToolResultTokens} min={0} max={8000} step={100} unit="tok" format={formatTokens} onChange={(v) => dispatch({ type: "updateRequest", patch: { averageToolResultTokens: v } })} />
          </>
        ) : null}
      </ControlGroup>

      {/* MODEL ---------------------------------------------------------- */}
      <ControlGroup title="Model">
        <div className="field">
          <label>Architecture</label>
          <Segmented<ArchitectureType>
            ariaLabel="Architecture"
            value={s.model.architecture}
            onChange={(v) => dispatch({ type: "updateModel", patch: { architecture: v } })}
            options={[
              { value: "dense", label: "Dense" },
              { value: "moe", label: "MoE" },
            ]}
          />
        </div>
        <NumericField label="Total parameters" value={s.model.totalParametersB} min={0.5} max={1000} log unit="B" onChange={(v) => dispatch({ type: "updateModel", patch: { totalParametersB: v, activeParametersB: Math.min(s.model.activeParametersB, v) } })} />
        <NumericField label="Active parameters" value={s.model.activeParametersB} min={0.1} max={s.model.totalParametersB} log unit="B" onChange={(v) => dispatch({ type: "updateModel", patch: { activeParametersB: Math.min(v, s.model.totalParametersB) } })} />
        <div className="field">
          <label>Attention mode</label>
          <Segmented<AttentionMode>
            ariaLabel="Attention mode"
            value={s.model.attentionMode}
            onChange={(v) => dispatch({ type: "updateModel", patch: { attentionMode: v } })}
            options={[
              { value: "full", label: "Full" },
              { value: "flash-full", label: "Flash" },
              { value: "sliding-window", label: "Sliding" },
              { value: "block-sparse", label: "Sparse" },
              { value: "linear-proxy", label: "Linear" },
            ]}
          />
        </div>
        <div className="field">
          <label>Weight precision</label>
          <Segmented<Precision>
            ariaLabel="Weight precision"
            value={s.model.weightPrecision}
            onChange={(v) => dispatch({ type: "updateModel", patch: { weightPrecision: v } })}
            options={PRECISIONS}
          />
        </div>
        <div className="field">
          <label>KV precision</label>
          <Segmented<Precision>
            ariaLabel="KV precision"
            value={s.model.kvPrecision}
            onChange={(v) => dispatch({ type: "updateModel", patch: { kvPrecision: v } })}
            options={PRECISIONS}
          />
        </div>
        {advanced ? (
          <>
            <NumericField label="Layers" value={s.model.layers} min={1} max={160} integer onChange={(v) => dispatch({ type: "updateModel", patch: { layers: v } })} />
            <NumericField label="KV heads" value={s.model.kvHeads} min={1} max={128} integer onChange={(v) => dispatch({ type: "updateModel", patch: { kvHeads: v } })} />
            <NumericField label="Head dim" value={s.model.headDim} min={1} max={256} integer onChange={(v) => dispatch({ type: "updateModel", patch: { headDim: v } })} />
            {s.model.attentionMode === "sliding-window" || s.model.attentionMode === "block-sparse" ? (
              <NumericField label="Window tokens" value={s.model.attentionWindowTokens} min={256} max={131072} log unit="tok" format={formatTokens} onChange={(v) => dispatch({ type: "updateModel", patch: { attentionWindowTokens: v } })} />
            ) : null}
          </>
        ) : null}
      </ControlGroup>

      {/* SERVING -------------------------------------------------------- */}
      <ControlGroup title="Serving">
        <NumericField label="Batch size" value={s.serving.batchSize} min={1} max={64} integer onChange={(v) => dispatch({ type: "updateServing", patch: { batchSize: v, activeSequences: v } })} />
        <NumericField label="GPUs" value={s.serving.numGpus} min={1} max={64} integer onChange={(v) => dispatch({ type: "updateServing", patch: { numGpus: v } })} />
        <NumericField label="Memory / GPU" value={s.serving.memoryPerGpuGB} min={8} max={192} step={8} unit="GB" onChange={(v) => dispatch({ type: "updateServing", patch: { memoryPerGpuGB: v } })} />
        <NumericField label="Incoming load" value={s.serving.incomingRequestsPerSecond} min={0} max={50} step={0.05} unit="rps" onChange={(v) => dispatch({ type: "updateServing", patch: { incomingRequestsPerSecond: v } })} />
        <NumericField label="GPU $/hour" value={s.serving.gpuHourlyPrice} min={0} max={50} step={0.1} unit="$/h" onChange={(v) => dispatch({ type: "updateServing", patch: { gpuHourlyPrice: v } })} />
        {advanced ? (
          <>
            <NumericField label="Base prefill TPS" value={s.serving.basePrefillTokensPerSecond} min={500} max={40000} step={500} onChange={(v) => dispatch({ type: "updateServing", patch: { basePrefillTokensPerSecond: v } })} />
            <NumericField label="Base decode TPS" value={s.serving.baseDecodeTokensPerSecond} min={5} max={400} step={5} onChange={(v) => dispatch({ type: "updateServing", patch: { baseDecodeTokensPerSecond: v } })} />
            <NumericField label="Reserved memory" value={s.serving.reservedMemoryGB} min={0} max={128} step={2} unit="GB" onChange={(v) => dispatch({ type: "updateServing", patch: { reservedMemoryGB: v } })} />
            <NumericField label="Realized utilization" value={s.serving.realizedUtilization} min={0.05} max={1} step={0.01} format={(v) => formatPct(v)} onChange={(v) => dispatch({ type: "updateServing", patch: { realizedUtilization: v } })} />
            <NumericField label="Interconnect penalty" value={s.serving.communicationPenalty} min={1} max={2} step={0.01} onChange={(v) => dispatch({ type: "updateServing", patch: { communicationPenalty: v } })} />
          </>
        ) : null}
      </ControlGroup>

      {/* RAG ------------------------------------------------------------ */}
      <ControlGroup title="Retrieval">
        <Toggle label="Retrieval enabled" checked={s.retrieval.enabled} onChange={(v) => dispatch({ type: "updateRetrieval", patch: { enabled: v } })} />
        {s.retrieval.enabled ? (
          <>
            <NumericField label="Retrieved chunks" value={s.request.retrievedChunks} min={0} max={64} integer onChange={(v) => dispatch({ type: "updateRequest", patch: { retrievedChunks: v } })} />
            <NumericField label="Chunk size" value={s.request.retrievedChunkTokens} min={100} max={4000} step={100} unit="tok" format={formatTokens} onChange={(v) => dispatch({ type: "updateRequest", patch: { retrievedChunkTokens: v } })} />
            <NumericField label="Corpus size" value={s.retrieval.corpusTokens} min={1000000} max={10000000000} log unit="tok" format={formatTokens} onChange={(v) => dispatch({ type: "updateRetrieval", patch: { corpusTokens: v } })} />
            <Toggle label="Quality proxy" checked={s.retrieval.qualityProxyEnabled} onChange={(v) => dispatch({ type: "updateRetrieval", patch: { qualityProxyEnabled: v } })} />
          </>
        ) : null}
      </ControlGroup>

      {/* AGENT ---------------------------------------------------------- */}
      <ControlGroup title="Agent & tools">
        <Toggle label="Agent enabled" checked={s.agent.enabled} onChange={(v) => dispatch({ type: "updateAgent", patch: { enabled: v } })} />
        {s.agent.enabled ? (
          <>
            <NumericField label="Max steps" value={s.agent.maxSteps} min={1} max={30} integer onChange={(v) => dispatch({ type: "updateAgent", patch: { maxSteps: v } })} />
            <NumericField label="Max tool calls" value={s.agent.maxToolCalls} min={0} max={40} integer onChange={(v) => dispatch({ type: "updateAgent", patch: { maxToolCalls: v } })} />
            <NumericField label="Step term. prob." value={s.agent.stepTerminationProbability} min={0} max={1} step={0.01} format={(v) => formatPct(v)} onChange={(v) => dispatch({ type: "updateAgent", patch: { stepTerminationProbability: v } })} />
            <NumericField label="Tool latency" value={s.agent.toolLatencyMs} min={0} max={5000} step={50} unit="ms" onChange={(v) => dispatch({ type: "updateAgent", patch: { toolLatencyMs: v } })} />
            <NumericField label="Tool $/call" value={s.agent.toolCostPerCall} min={0} max={0.1} step={0.001} unit="$" onChange={(v) => dispatch({ type: "updateAgent", patch: { toolCostPerCall: v } })} />
          </>
        ) : null}
        <NumericField label="Retry probability" value={s.agent.retryProbability} min={0} max={1} step={0.01} format={(v) => formatPct(v)} onChange={(v) => dispatch({ type: "updateAgent", patch: { retryProbability: v } })} />
        <NumericField label="Max retries" value={s.agent.maxRetries} min={0} max={6} integer onChange={(v) => dispatch({ type: "updateAgent", patch: { maxRetries: v } })} />
      </ControlGroup>

      {/* PRICING -------------------------------------------------------- */}
      <ControlGroup title="Pricing">
        <div className="field">
          <label>Mode</label>
          <Segmented<PricingMode>
            ariaLabel="Pricing mode"
            value={s.pricing.mode}
            onChange={(v) => dispatch({ type: "updatePricing", patch: { mode: v } })}
            options={[
              { value: "provider-api", label: "API" },
              { value: "self-hosted", label: "Self-host" },
              { value: "compare", label: "Compare" },
            ]}
          />
        </div>
        <NumericField label="Fresh input $/Mtok" value={s.pricing.freshInputPricePerMTok} min={0} max={50} step={0.1} unit="$" onChange={(v) => dispatch({ type: "updatePricing", patch: { freshInputPricePerMTok: v } })} />
        <NumericField label="Cached input $/Mtok" value={s.pricing.cachedInputPricePerMTok} min={0} max={50} step={0.05} unit="$" onChange={(v) => dispatch({ type: "updatePricing", patch: { cachedInputPricePerMTok: v } })} />
        <NumericField label="Output $/Mtok" value={s.pricing.outputPricePerMTok} min={0} max={120} step={0.5} unit="$" onChange={(v) => dispatch({ type: "updatePricing", patch: { outputPricePerMTok: v } })} />
        {advanced ? (
          <NumericField label="Provider batch discount" value={s.pricing.providerBatchDiscount} min={0} max={0.95} step={0.05} format={(v) => formatPct(v)} onChange={(v) => dispatch({ type: "updatePricing", patch: { providerBatchDiscount: v } })} />
        ) : null}
      </ControlGroup>

      {/* BUDGETS -------------------------------------------------------- */}
      <ControlGroup title="Budgets">
        <NumericField label="Max input tokens" value={s.budgets.maxInputTokens} min={0} max={256000} log unit="tok" format={formatTokens} onChange={(v) => dispatch({ type: "updateBudgets", patch: { maxInputTokens: v } })} />
        <NumericField label="Max output tokens" value={s.budgets.maxOutputTokens} min={0} max={16000} step={100} unit="tok" format={formatTokens} onChange={(v) => dispatch({ type: "updateBudgets", patch: { maxOutputTokens: v } })} />
        <NumericField label="Max tool calls" value={s.budgets.maxToolCalls} min={0} max={40} integer onChange={(v) => dispatch({ type: "updateBudgets", patch: { maxToolCalls: v } })} />
        <NumericField label="Max latency" value={s.budgets.maxLatencyMs} min={1000} max={180000} step={1000} unit="ms" onChange={(v) => dispatch({ type: "updateBudgets", patch: { maxLatencyMs: v } })} />
        <NumericField label="Max $ / request" value={s.budgets.maxCostDollars} min={0.001} max={10} step={0.01} unit="$" onChange={(v) => dispatch({ type: "updateBudgets", patch: { maxCostDollars: v } })} />
        <div className="field">
          <label>Degradation policy</label>
          <select
            value={s.budgets.degradationPolicy}
            onChange={(e) => dispatch({ type: "updateBudgets", patch: { degradationPolicy: e.target.value as DegradationPolicy } })}
            aria-label="Degradation policy"
          >
            <option value="reject">Reject</option>
            <option value="reduce-context">Reduce context</option>
            <option value="reduce-output">Reduce output</option>
            <option value="reduce-tools">Reduce tools</option>
            <option value="route-batch">Route to batch</option>
          </select>
        </div>
      </ControlGroup>
    </aside>
  );
}
