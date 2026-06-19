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
import { COLORS, chartMargin } from "../../lib/theme";
import { formatGB, formatNumber, formatTokens } from "../../lib/format";
import {
  generateAttentionScalingSeries,
  generateParamMemorySeries,
} from "../../domain";
import type { Scenario } from "../../domain/types";

export function AttentionScalingChart({ scenario }: { scenario: Scenario }) {
  const data = generateAttentionScalingSeries(scenario);
  return (
    <ChartCard
      eyebrow="Architecture"
      title="Attention scaling comparison"
      question="Which strategies avoid full all-to-all attention growth?"
      summary={
        <>
          On log–log axes, full and Flash attention share the same O(n²) slope
          (Flash only lowers the constant). Sliding-window, block-sparse and
          linear/state-space proxies bend toward linear, and bounded retrieval
          holds query-time work roughly flat as the corpus grows.
        </>
      }
      warning="This chart compares normalized work under simplified assumptions. It does not predict provider invoices or model quality."
      formula={{
        meaning:
          "Normalized attention work by mode. Flash keeps the quadratic exponent but a smaller coefficient; sliding-window is ~O(n·w); linear is O(n); bounded retrieval fixes query-time context.",
        formula:
          "full = n²\nflash = 0.55·n²\nsliding = 0.8·n·min(n,w)\nsparse = 0.7·(n·min(n,w)+n·g)\nlinear = 20·n",
        assumptions: [
          "Quality, hardware support and architecture compatibility are NOT captured.",
          "Flash is a constant-factor / memory-traffic improvement, not sub-quadratic.",
        ],
        improve: [
          "Bound query-time context via retrieval and summaries.",
          "Use local/sparse attention windows for very long sequences.",
        ],
      }}
    >
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={data} margin={chartMargin}>
          <CartesianGrid stroke={COLORS.grid} />
          <XAxis dataKey="sequence" type="number" scale="log" domain={["dataMin", "dataMax"]} tickFormatter={(v) => formatTokens(v as number)} stroke={COLORS.muted} />
          <YAxis type="number" scale="log" domain={["dataMin", "dataMax"]} tickFormatter={(v) => formatNumber(v as number)} stroke={COLORS.muted} width={64} label={{ value: "normalized work", angle: -90, position: "insideLeft", fill: COLORS.muted, fontSize: 11 }} />
          <Tooltip formatter={(v: number, n: string) => [formatNumber(v), n]} labelFormatter={(v) => `${formatTokens(v as number)} seq`} />
          <Legend />
          <Line type="monotone" dataKey="full" name="Exact full" stroke={COLORS.invalid} dot={false} strokeWidth={2} />
          <Line type="monotone" dataKey="flash" name="Flash (exact)" stroke={COLORS.rust} dot={false} strokeWidth={2} strokeDasharray="5 3" />
          <Line type="monotone" dataKey="sliding" name="Sliding window" stroke={COLORS.caution} dot={false} strokeWidth={2} />
          <Line type="monotone" dataKey="sparse" name="Block sparse" stroke={COLORS.plum} dot={false} strokeWidth={2} />
          <Line type="monotone" dataKey="linear" name="Linear / SSM proxy" stroke={COLORS.teal} dot={false} strokeWidth={2} />
          <Line type="monotone" dataKey="retrieval" name="Bounded retrieval" stroke={COLORS.improve} dot={false} strokeWidth={2} strokeDasharray="2 2" />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function ParamMemoryChart({ scenario }: { scenario: Scenario }) {
  const data = generateParamMemorySeries();
  const gpu = scenario.serving.numGpus * scenario.serving.memoryPerGpuGB;
  return (
    <ChartCard
      eyebrow="Architecture"
      title="Total parameters vs weight memory"
      question="How much memory is required just to hold the model?"
      summary={
        <>
          Weight memory is parameters × bytes-per-weight. At{" "}
          <b>{formatNumber(scenario.model.totalParametersB)}B</b> params in{" "}
          {scenario.model.weightPrecision.toUpperCase()}, weights need about{" "}
          <b>{formatGB(scenario.model.totalParametersB * (scenario.model.weightPrecision === "int4" ? 0.5 : scenario.model.weightPrecision === "fp32" ? 4 : scenario.model.weightPrecision === "fp16" || scenario.model.weightPrecision === "bf16" ? 2 : 1))}</b>.
          Total parameters drive deployment memory.
        </>
      }
      formula={{
        meaning:
          "Weight memory depends only on total parameters and precision. This is a deployment/memory question — distinct from per-token compute.",
        formula: "weightGB = totalParametersB × bytesPerWeight\nFP16=2, INT8/FP8=1, INT4=0.5 bytes",
        assumptions: [
          "Decimal GB; runtime overhead is modelled separately as reserved memory.",
        ],
        improve: [
          "Quantise weights (INT8/INT4) to fit smaller GPUs.",
          "Shard across GPUs when a single device is insufficient.",
        ],
      }}
    >
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data} margin={chartMargin}>
          <CartesianGrid stroke={COLORS.grid} />
          <XAxis dataKey="totalParametersB" type="number" scale="log" domain={["dataMin", "dataMax"]} tickFormatter={(v) => `${formatNumber(v as number)}B`} stroke={COLORS.muted} />
          <YAxis tickFormatter={(v) => formatGB(v as number)} stroke={COLORS.muted} width={70} />
          <Tooltip formatter={(v: number, n: string) => [formatGB(v), n]} labelFormatter={(v) => `${formatNumber(v as number)}B params`} />
          <Legend />
          {gpu > 0 ? <ReferenceLine y={gpu} stroke={COLORS.muted} strokeDasharray="4 3" label={{ value: `GPU pool ${formatGB(gpu)}`, fontSize: 10, fill: COLORS.muted, position: "insideTopRight" }} /> : null}
          <ReferenceLine x={scenario.model.totalParametersB} stroke={COLORS.current} strokeDasharray="2 2" label={{ value: "current", fontSize: 10, fill: COLORS.current }} />
          <Line type="monotone" dataKey="fp16" name="FP16 / BF16" stroke={COLORS.current} dot={false} strokeWidth={2} />
          <Line type="monotone" dataKey="int8" name="INT8 / FP8" stroke={COLORS.teal} dot={false} strokeWidth={2} />
          <Line type="monotone" dataKey="int4" name="INT4" stroke={COLORS.plum} dot={false} strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function ActiveParamScatterChart({ scenario }: { scenario: Scenario }) {
  // Build illustrative reference points plus the current model.
  const references = [
    { name: "Dense 7B", total: 7, active: 7, dense: true },
    { name: "Dense 70B", total: 70, active: 70, dense: true },
    { name: "MoE 46.7B/12.9B", total: 46.7, active: 12.9, dense: false },
    { name: "MoE 8×22B", total: 141, active: 39, dense: false },
  ];
  const points = references.map((r) => ({
    activeParametersB: r.active,
    normalizedCompute: (r.active / 7) ** 0.75,
    totalParametersB: r.total,
    name: r.name,
    category: r.dense ? "Dense" : "MoE",
  }));
  const currentPoint = {
    activeParametersB: scenario.model.activeParametersB,
    normalizedCompute: (scenario.model.activeParametersB / 7) ** 0.75,
    totalParametersB: scenario.model.totalParametersB,
    name: "Current",
    category: scenario.model.architecture === "moe" ? "MoE" : "Dense",
  };

  const dense = points.filter((p) => p.category === "Dense");
  const moe = points.filter((p) => p.category === "MoE");

  return (
    <ChartCard
      eyebrow="Architecture"
      title="Active parameters vs per-token compute"
      question="How does active model size affect per-token work?"
      summary={
        <>
          Per-token compute tracks <b>active</b> parameters (point position),
          while <b>total</b> parameters (point size) drive memory. MoE models sit
          to the left of dense models of the same total size — but a routing /
          communication penalty means MoE cost is not equal to a dense model
          with the same active count.
        </>
      }
      formula={{
        meaning:
          "Active parameters are the main per-token compute driver; total parameters are a memory/deployment driver. MoE separates the two.",
        formula: "parameterPenalty = (activeB / 7)^0.75\nweightGB ∝ totalParametersB",
        assumptions: [
          "Communication/routing penalty applies to MoE decode (serving control).",
          "No claim that MoE equals dense active-size cost exactly.",
        ],
        improve: [
          "Use MoE to grow capacity while bounding active compute.",
          "Account for interconnect penalty when comparing.",
        ],
      }}
    >
      <ResponsiveContainer width="100%" height={300}>
        <ScatterChart margin={chartMargin}>
          <CartesianGrid stroke={COLORS.grid} />
          <XAxis type="number" dataKey="activeParametersB" name="Active params (B)" tickFormatter={(v) => `${v}B`} stroke={COLORS.muted} label={{ value: "active parameters (B)", position: "insideBottom", offset: -2, fill: COLORS.muted, fontSize: 11 }} />
          <YAxis type="number" dataKey="normalizedCompute" name="Normalized compute" stroke={COLORS.muted} width={56} />
          <ZAxis type="number" dataKey="totalParametersB" range={[60, 400]} name="Total params (B)" />
          <Tooltip
            cursor={{ strokeDasharray: "3 3" }}
            formatter={(v: number, n: string) => [n.includes("params") ? `${v}B` : (v as number).toFixed(2), n]}
            labelFormatter={() => ""}
          />
          <Legend />
          <Scatter name="Dense" data={dense} fill={COLORS.current} />
          <Scatter name="MoE" data={moe} fill={COLORS.plum} />
          <Scatter name="Current scenario" data={[currentPoint]} fill={COLORS.improve} shape="star" />
        </ScatterChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
