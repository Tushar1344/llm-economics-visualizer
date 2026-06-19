import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { ChartCard } from "../ChartCard";
import { Segmented } from "../primitives";
import { COLORS, chartMargin } from "../../lib/theme";
import { formatMs, formatNumber, formatRps, formatTokens } from "../../lib/format";
import {
  generateBatchSeries,
  generateConcurrencySeries,
  generateTailLatencySeries,
  latencyMetrics,
} from "../../domain";
import type { Scenario } from "../../domain/types";

type Scale = "log" | "linear";

export function BatchThroughputChart({ scenario }: { scenario: Scenario }) {
  const data = generateBatchSeries(scenario);
  const saturation = data.find(
    (d, i) => i > 0 && d.effectiveThroughput - data[i - 1].effectiveThroughput < 0.02 * data[i - 1].effectiveThroughput,
  );
  const firstOom = data.find((d) => d.isOom);
  return (
    <ChartCard
      eyebrow="Serving"
      title="Batch size vs throughput"
      question="Where does batching stop helping?"
      summary={
        <>
          Throughput rises with batch size then saturates
          {saturation ? ` near batch ${saturation.batchSize}` : ""}. Effective
          throughput is penalised by memory and queue pressure
          {firstOom ? `; OOM begins at batch ${firstOom.batchSize}` : ""}.
        </>
      }
      formula={{
        meaning:
          "Batch efficiency is a saturating curve, so per-request service rate improves with diminishing returns; memory and queue penalties cap the effective gain.",
        formula: "batchEff(b) = 1 + gain × (1 − e^(−(b−1)/scale))\nmaxRPS = batch / serviceTime",
        assumptions: [
          "Saturating gain prevents unbounded throughput.",
          "OOM/queue penalties applied to effective throughput separately.",
        ],
        improve: [
          "Right-size batch to the latency SLA, not maximum throughput.",
          "Reduce context so larger batches stay memory-feasible.",
        ],
      }}
    >
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data} margin={chartMargin}>
          <CartesianGrid stroke={COLORS.grid} />
          <XAxis dataKey="batchSize" stroke={COLORS.muted} type="number" />
          <YAxis tickFormatter={(v) => formatNumber(v as number)} stroke={COLORS.muted} width={56} label={{ value: "req/s", angle: -90, position: "insideLeft", fill: COLORS.muted, fontSize: 11 }} />
          <Tooltip formatter={(v: number, n: string) => [formatRps(v), n]} labelFormatter={(v) => `batch ${v}`} />
          <Legend />
          <ReferenceLine x={scenario.serving.batchSize} stroke={COLORS.current} strokeDasharray="4 3" label={{ value: "current", fontSize: 10, fill: COLORS.current }} />
          {firstOom ? <ReferenceLine x={firstOom.batchSize} stroke={COLORS.invalid} strokeDasharray="2 2" label={{ value: "OOM", fontSize: 10, fill: COLORS.invalid }} /> : null}
          <Line type="monotone" dataKey="rawThroughput" name="Raw throughput" stroke={COLORS.muted} dot={false} strokeWidth={2} strokeDasharray="4 3" />
          <Line type="monotone" dataKey="effectiveThroughput" name="Effective throughput" stroke={COLORS.current} dot={false} strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function BatchFrontierChart({ scenario }: { scenario: Scenario }) {
  const data = generateBatchSeries(scenario);
  const sla = scenario.budgets.maxLatencyMs;
  const points = data.map((d) => ({
    throughput: d.effectiveThroughput,
    p95: d.p95Latency,
    batchSize: d.batchSize,
    withinSla: d.p95Latency <= sla && !d.isOom,
  }));
  const slaOk = points.filter((p) => p.withinSla);

  return (
    <ChartCard
      eyebrow="Serving"
      title="Throughput vs p95 latency frontier"
      question="What latency is purchased for each unit of throughput?"
      summary={
        <>
          Each point is one batch size. {slaOk.length} of {points.length} batch
          settings stay within the {formatMs(sla)} p95 SLA. The Pareto frontier
          is the upper-left envelope — more throughput at lower latency.
        </>
      }
      formula={{
        meaning:
          "A scatter of (throughput, p95) over batch sizes makes the latency–throughput tradeoff explicit without misleading dual axes.",
        formula: "p95 = serviceLatency × (1 + 0.65 × queueMultiplier)",
        assumptions: [
          "Percentile multipliers are pedagogical proxies, not queueing guarantees.",
          "SLA comes from the request budget.",
        ],
        improve: [
          "Pick the largest batch still inside the SLA band.",
          "Relax the SLA (offline batch) to unlock larger batches.",
        ],
      }}
    >
      <ResponsiveContainer width="100%" height={280}>
        <ScatterChart margin={chartMargin}>
          <CartesianGrid stroke={COLORS.grid} />
          <XAxis type="number" dataKey="throughput" name="Throughput" tickFormatter={(v) => formatNumber(v as number)} stroke={COLORS.muted} label={{ value: "req/s", position: "insideBottom", offset: -2, fill: COLORS.muted, fontSize: 11 }} />
          <YAxis type="number" dataKey="p95" name="p95" tickFormatter={(v) => formatMs(v as number)} stroke={COLORS.muted} width={64} />
          <ZAxis type="number" dataKey="batchSize" range={[40, 220]} name="batch" />
          <Tooltip
            cursor={{ strokeDasharray: "3 3" }}
            formatter={(v: number, n: string) => [n === "p95" ? formatMs(v) : n === "Throughput" ? formatRps(v) : v, n]}
          />
          <ReferenceLine y={sla} stroke={COLORS.invalid} strokeDasharray="4 3" label={{ value: "SLA", fontSize: 10, fill: COLORS.invalid }} />
          <Scatter name="Within SLA" data={points.filter((p) => p.withinSla)} fill={COLORS.improve} />
          <Scatter name="SLA violation / OOM" data={points.filter((p) => !p.withinSla)} fill={COLORS.invalid} />
        </ScatterChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function ConcurrencyChart({
  scenario,
  scale,
  onScale,
}: {
  scenario: Scenario;
  scale: Scale;
  onScale: (s: Scale) => void;
}) {
  const data = generateConcurrencySeries(scenario);
  const cur = latencyMetrics(scenario);
  void cur;
  return (
    <ChartCard
      eyebrow="Serving"
      title="Context vs maximum concurrency"
      question="How quickly does long context consume concurrency?"
      toolbar={
        <Segmented
          ariaLabel="X axis scale"
          value={scale}
          onChange={onScale}
          options={[
            { value: "log", label: "Log" },
            { value: "linear", label: "Linear" },
          ]}
        />
      }
      summary={
        <>
          Memory-feasible concurrency falls steeply as context grows, because KV
          cache per request scales with context. Lower KV precision (FP8/INT8)
          shifts the curve up, buying back concurrency.
        </>
      }
      formula={{
        meaning:
          "Max concurrency is available KV memory divided by KV memory per request. KV per request grows with context length.",
        formula: "maxConc = floor(availableKv / (kvPerReq × overhead))",
        assumptions: [
          "Weights and reserved memory are subtracted first.",
          "Alternative precisions recompute KV bytes per token.",
        ],
        improve: [
          "Adopt grouped-query / multi-query attention to cut KV heads.",
          "Quantise the KV cache to FP8 or INT8.",
        ],
      }}
    >
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data} margin={chartMargin}>
          <CartesianGrid stroke={COLORS.grid} />
          <XAxis dataKey="contextTokens" type="number" scale={scale === "log" ? "log" : "linear"} domain={scale === "log" ? ["dataMin", "dataMax"] : [0, "dataMax"]} tickFormatter={(v) => formatTokens(v as number)} stroke={COLORS.muted} />
          <YAxis tickFormatter={(v) => formatNumber(v as number)} stroke={COLORS.muted} width={56} label={{ value: "max req", angle: -90, position: "insideLeft", fill: COLORS.muted, fontSize: 11 }} />
          <Tooltip formatter={(v: number, n: string) => [formatNumber(v), n]} labelFormatter={(v) => `${formatTokens(v as number)} ctx`} />
          <Legend />
          <Line type="monotone" dataKey="fp16" name="FP16 KV" stroke={COLORS.current} dot={false} strokeWidth={2} />
          <Line type="monotone" dataKey="fp8" name="FP8 KV" stroke={COLORS.teal} dot={false} strokeWidth={2} />
          <Line type="monotone" dataKey="int8" name="INT8 KV" stroke={COLORS.plum} dot={false} strokeWidth={2} strokeDasharray="5 3" />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function TailLatencyChart({ scenario }: { scenario: Scenario }) {
  const data = generateTailLatencySeries(scenario);
  const cur = latencyMetrics(scenario);
  return (
    <ChartCard
      eyebrow="Queueing"
      title="Load vs tail latency"
      question="Why does latency become unstable near saturation?"
      summary={
        <>
          As offered load (ρ) approaches 1, queueing inflates p95/p99 sharply.
          Current load is ρ&nbsp;<b>{Number.isFinite(cur.offeredLoad) ? cur.offeredLoad.toFixed(2) : "∞"}</b>.
          Beyond ρ&nbsp;=&nbsp;1 the system is unstable and latency is unbounded.
        </>
      }
      warning="Percentile curves are pedagogical proxies, not queueing-theory guarantees."
      formula={{
        meaning:
          "Utilisation ρ = arrival rate / max service rate. A nonlinear queue multiplier drives tail percentiles up as ρ → 1.",
        formula: "ρ = incomingRPS / maxServiceRPS\nqMult = 1 / max(1−ρ, 0.02)\np99 = service × (1 + 1.2 × qMult)",
        assumptions: [
          "Single shared queue; no priority classes.",
          "ρ ≥ 1 marks instability (latency unbounded).",
        ],
        improve: [
          "Add capacity or shed load before ρ reaches ~0.8.",
          "Use admission control and async escalation for spikes.",
        ],
      }}
    >
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data} margin={chartMargin}>
          <CartesianGrid stroke={COLORS.grid} />
          <XAxis dataKey="load" type="number" domain={[0, 1.2]} tickFormatter={(v) => (v as number).toFixed(1)} stroke={COLORS.muted} label={{ value: "offered load ρ", position: "insideBottom", offset: -2, fill: COLORS.muted, fontSize: 11 }} />
          <YAxis tickFormatter={(v) => formatMs(v as number)} stroke={COLORS.muted} width={64} />
          <Tooltip formatter={(v: number, n: string) => [formatMs(v), n]} labelFormatter={(v) => `ρ ${v}`} />
          <Legend />
          <ReferenceLine x={1} stroke={COLORS.invalid} strokeDasharray="4 3" label={{ value: "ρ = 1 unstable", fontSize: 10, fill: COLORS.invalid }} />
          {Number.isFinite(cur.offeredLoad) ? <ReferenceLine x={Math.min(1.2, cur.offeredLoad)} stroke={COLORS.current} strokeDasharray="2 2" label={{ value: "current", fontSize: 10, fill: COLORS.current }} /> : null}
          <Line type="monotone" dataKey="p50" name="p50" stroke={COLORS.sage} dot={false} strokeWidth={2} />
          <Line type="monotone" dataKey="p95" name="p95" stroke={COLORS.caution} dot={false} strokeWidth={2} />
          <Line type="monotone" dataKey="p99" name="p99" stroke={COLORS.invalid} dot={false} strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
