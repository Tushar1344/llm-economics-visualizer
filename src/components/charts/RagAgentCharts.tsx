import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartCard } from "../ChartCard";
import { COLORS, chartMargin } from "../../lib/theme";
import { formatMoney, formatTokens, formatPct } from "../../lib/format";
import {
  generateRetrievalSeries,
  generateToolAmplificationSeries,
} from "../../domain";
import type { Scenario } from "../../domain/types";

export function ToolAmplificationChart({ scenario }: { scenario: Scenario }) {
  const data = generateToolAmplificationSeries(scenario);
  return (
    <ChartCard
      eyebrow="Agents"
      title="Tool-call amplification"
      question="How do tools amplify cost and accumulated context?"
      summary={
        <>
          Each tool call adds API input/output, external tool cost and retry
          overhead, and its result tokens accumulate into later context. By{" "}
          <b>{data.length - 1}</b> calls, context grows by about{" "}
          <b>{formatTokens(data[data.length - 1]?.contextGrowthTokens ?? 0)}</b>{" "}
          tokens — compounding model cost.
        </>
      }
      formula={{
        meaning:
          "Tool results re-enter the model input, so cost is multiplicative in the number of steps. Hard caps bound the worst case.",
        formula: "expectedToolCalls = min(callsPerStep × E[steps], maxToolCalls)\ncontextGrowth = calls × avgToolResultTokens",
        assumptions: [
          "Tools modelled on the serial critical path.",
          "Result tokens persist into subsequent input.",
        ],
        improve: [
          "Summarise tool results before re-injecting them.",
          "Cap max tool calls and max result tokens.",
        ],
      }}
    >
      <ResponsiveContainer width="100%" height={300}>
        <ComposedChart data={data} margin={chartMargin}>
          <CartesianGrid stroke={COLORS.grid} />
          <XAxis dataKey="maxToolCalls" stroke={COLORS.muted} type="number" label={{ value: "max tool calls", position: "insideBottom", offset: -2, fill: COLORS.muted, fontSize: 11 }} />
          <YAxis yAxisId="cost" tickFormatter={(v) => formatMoney(v as number)} stroke={COLORS.muted} width={64} />
          <YAxis yAxisId="ctx" orientation="right" tickFormatter={(v) => formatTokens(v as number)} stroke={COLORS.muted} />
          <Tooltip formatter={(v: number, n: string) => [n.includes("context") ? formatTokens(v) : formatMoney(v), n]} labelFormatter={(v) => `${v} calls`} />
          <Legend />
          <ReferenceLine yAxisId="cost" x={scenario.budgets.maxToolCalls} stroke={COLORS.invalid} strokeDasharray="3 3" label={{ value: "budget", fontSize: 10, fill: COLORS.invalid }} />
          <Bar yAxisId="cost" dataKey="modelInput" stackId="c" name="Model input" fill={COLORS.current} />
          <Bar yAxisId="cost" dataKey="modelOutput" stackId="c" name="Model output" fill={COLORS.teal} />
          <Bar yAxisId="cost" dataKey="toolApi" stackId="c" name="Tool API" fill={COLORS.caution} />
          <Bar yAxisId="cost" dataKey="retryOverhead" stackId="c" name="Retry overhead" fill={COLORS.plum} />
          <Line yAxisId="ctx" type="monotone" dataKey="contextGrowthTokens" name="Context growth" stroke={COLORS.rust} strokeWidth={2} dot={false} strokeDasharray="5 3" />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function RetrievalQualityChart({ scenario }: { scenario: Scenario }) {
  const data = generateRetrievalSeries(scenario);
  const hasQuality = data.some((d) => d.quality !== null);
  // find plateau (quality gain < 1%)
  let plateau: number | null = null;
  for (let i = 1; i < data.length; i += 1) {
    const a = data[i - 1].quality;
    const b = data[i].quality;
    if (a !== null && b !== null && b - a < 0.005 && plateau === null && i > 2) {
      plateau = data[i].chunks;
    }
  }
  return (
    <ChartCard
      eyebrow="RAG"
      title="Retrieved chunks vs cost & quality proxy"
      question="Where is the retrieval sweet spot?"
      summary={
        <>
          Cost rises roughly linearly with retrieved chunks while the quality
          proxy saturates{plateau ? ` near ${plateau} chunks` : ""} and then
          declines as noise crowds out signal. The proxy is a synthetic teaching
          aid, not measured accuracy.
        </>
      }
      warning="Quality is a synthetic proxy — not accuracy. Calibrate against real evaluations or disable it."
      formula={{
        meaning:
          "Bounded retrieval keeps query-time model context fixed regardless of corpus size; indexing/retrieval costs are separate. The quality proxy saturates then over-loads.",
        formula: "qualityProxy = base + gain·(1−e^(−k/scale)) − overload·max(0,k−thr)²",
        assumptions: [
          "Proxy parameters are synthetic and disableable.",
          "Indexing/storage costs are tracked separately, not shown here.",
        ],
        improve: [
          "Set top-k near the plateau, not the maximum.",
          "Add a reranker so fewer chunks carry more signal.",
        ],
      }}
    >
      <ResponsiveContainer width="100%" height={300}>
        <ComposedChart data={data} margin={chartMargin}>
          <CartesianGrid stroke={COLORS.grid} />
          <XAxis dataKey="chunks" stroke={COLORS.muted} type="number" label={{ value: "retrieved chunks", position: "insideBottom", offset: -2, fill: COLORS.muted, fontSize: 11 }} />
          <YAxis yAxisId="cost" tickFormatter={(v) => formatMoney(v as number)} stroke={COLORS.muted} width={64} />
          <YAxis yAxisId="q" orientation="right" domain={[0, 1]} tickFormatter={(v) => formatPct(v as number)} stroke={COLORS.muted} />
          <Tooltip formatter={(v: number, n: string) => [n.includes("proxy") ? formatPct(v) : formatMoney(v), n]} labelFormatter={(v) => `${v} chunks`} />
          <Legend />
          <ReferenceLine yAxisId="cost" x={scenario.request.retrievedChunks} stroke={COLORS.current} strokeDasharray="3 3" label={{ value: "current", fontSize: 10, fill: COLORS.current }} />
          {plateau ? <ReferenceLine yAxisId="q" x={plateau} stroke={COLORS.improve} strokeDasharray="2 2" label={{ value: "plateau", fontSize: 10, fill: COLORS.improve }} /> : null}
          <Area yAxisId="cost" type="monotone" dataKey="cost" name="Cost / request" stroke={COLORS.current} fill={COLORS.current} fillOpacity={0.08} strokeWidth={2} />
          {hasQuality ? <Line yAxisId="q" type="monotone" dataKey="quality" name="Quality proxy" stroke={COLORS.caution} strokeWidth={2} dot={false} /> : null}
        </ComposedChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

