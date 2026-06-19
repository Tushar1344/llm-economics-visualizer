import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartCard } from "../ChartCard";
import { Segmented } from "../primitives";
import { COLORS, SERIES, chartMargin } from "../../lib/theme";
import {
  formatMoney,
  formatMs,
  formatTokens,
  formatPct,
} from "../../lib/format";
import {
  generateCacheSeries,
  generateContextLatencySeries,
  generateOutputCostSeries,
  tokenMetrics,
} from "../../domain";
import type { Scenario } from "../../domain/types";

type Scale = "log" | "linear";

const tokenSegments = [
  { key: "system", label: "System", color: SERIES[5] },
  { key: "user", label: "User prompt", color: COLORS.current },
  { key: "history", label: "History", color: COLORS.teal },
  { key: "retrieved", label: "Retrieved", color: COLORS.plum },
  { key: "toolSchema", label: "Tool schema", color: COLORS.caution },
  { key: "toolResults", label: "Tool results", color: COLORS.rust },
];

export function TokenCompositionChart({ scenario }: { scenario: Scenario }) {
  const t = tokenMetrics(scenario);
  const retrieved = t.retrievedTokens;
  const row: Record<string, number | string> = {
    name: "Input",
    system: scenario.request.systemTokens,
    user: scenario.request.userPromptTokens,
    history: scenario.request.historyTokens,
    retrieved,
    toolSchema: scenario.request.toolSchemaTokens,
    toolResults: t.expectedToolResultTokens,
  };
  const outputRow: Record<string, number | string> = {
    name: "Output",
    output: scenario.request.outputTokens,
  };

  const total = t.totalInputTokens;
  const userPct = total > 0 ? scenario.request.userPromptTokens / total : 0;

  return (
    <ChartCard
      eyebrow="Request anatomy"
      title="Token composition"
      question="What occupies the request context?"
      summary={
        <>
          Total input is <b>{formatTokens(total)}</b> tokens; the user prompt is
          only <b>{formatPct(userPct)}</b> of it. Output is{" "}
          <b>{formatTokens(scenario.request.outputTokens)}</b> tokens, billed
          and generated separately.
        </>
      }
      formula={{
        meaning:
          "Total input is the sum of system, user, history, retrieved, tool-schema and expected tool-result tokens. The user prompt is usually a small fraction.",
        formula:
          "totalInputTokens = system + user + history\n  + retrievedChunks × chunkTokens\n  + toolSchema + expectedToolResultTokens",
        assumptions: [
          "Tool-result tokens are the expected value across capped agent steps.",
          "Retrieved tokens count only when retrieval is enabled.",
        ],
        improve: [
          "Cap history with a rolling summary or last-N-turn window.",
          "Reduce retrieved chunks once quality plateaus.",
        ],
      }}
    >
      <ResponsiveContainer width="100%" height={150}>
        <BarChart
          layout="vertical"
          data={[row, outputRow]}
          margin={chartMargin}
          stackOffset="none"
        >
          <CartesianGrid horizontal={false} stroke={COLORS.grid} />
          <XAxis
            type="number"
            tickFormatter={(v) => formatTokens(v as number)}
            stroke={COLORS.muted}
          />
          <YAxis type="category" dataKey="name" width={60} stroke={COLORS.muted} />
          <Tooltip
            formatter={(v: number, n: string) => [formatTokens(v), n]}
          />
          <Legend />
          {tokenSegments.map((s) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              stackId="in"
              name={s.label}
              fill={s.color}
              radius={[0, 0, 0, 0]}
            />
          ))}
          <Bar dataKey="output" stackId="out" name="Output" fill={COLORS.sage} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function ContextLatencyChart({
  scenario,
  scale,
  onScale,
}: {
  scenario: Scenario;
  scale: Scale;
  onScale: (s: Scale) => void;
}) {
  const data = generateContextLatencySeries(scenario);
  const current = tokenMetrics(scenario).totalInputTokens;
  const firstOom = data.find((d) => d.isOom);
  const crossover = data.find((d) => d.prefillSeconds > d.decodeSeconds);

  return (
    <ChartCard
      eyebrow="Scaling"
      title="Context length vs latency"
      question="How does longer context change prefill, decode, and total latency?"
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
          Prefill grows super-linearly with context while decode is fixed by
          output length.{" "}
          {crossover
            ? `Prefill overtakes decode near ${formatTokens(crossover.contextTokens)} tokens.`
            : "Decode dominates across this range."}{" "}
          {firstOom
            ? `Memory becomes infeasible beyond ${formatTokens(firstOom.contextTokens)}.`
            : ""}
        </>
      }
      warning="Normalized illustrative model — calibrate before capacity planning."
      formula={{
        meaning:
          "Prefill latency scales with input tokens divided by an effective prefill rate that falls as attention pressure rises. Decode latency depends on output tokens and an effective decode rate.",
        formula:
          "prefillMs = inputTokens / effPrefillTPS × 1000\neffPrefillTPS = basePrefillTPS × batchGain / pressure^0.35\ndecodeMs = outputTokens / effDecodeTPS × 1000",
        assumptions: [
          "Attention pressure is normalized against an 8k reference context.",
          "Prefill is parallel; decode is strictly sequential.",
        ],
        improve: [
          "Use bounded retrieval / summaries to cap the prefill context.",
          "Switch to a sliding-window attention mode for long inputs.",
        ],
      }}
    >
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data} margin={chartMargin}>
          <CartesianGrid stroke={COLORS.grid} />
          <XAxis
            dataKey="contextTokens"
            scale={scale === "log" ? "log" : "linear"}
            domain={scale === "log" ? ["dataMin", "dataMax"] : [0, "dataMax"]}
            type="number"
            tickFormatter={(v) => formatTokens(v as number)}
            stroke={COLORS.muted}
          />
          <YAxis
            tickFormatter={(v) => `${v}s`}
            stroke={COLORS.muted}
            label={{ value: "seconds", angle: -90, position: "insideLeft", fill: COLORS.muted, fontSize: 11 }}
          />
          <Tooltip
            formatter={(v: number, n: string) => [`${v.toFixed(2)} s`, n]}
            labelFormatter={(v) => `${formatTokens(v as number)} ctx`}
          />
          <Legend />
          <ReferenceLine
            x={current}
            stroke={COLORS.current}
            strokeDasharray="4 3"
            label={{ value: "current", fontSize: 10, fill: COLORS.current }}
          />
          {firstOom ? (
            <ReferenceLine
              x={firstOom.contextTokens}
              stroke={COLORS.invalid}
              strokeDasharray="2 2"
              label={{ value: "OOM", fontSize: 10, fill: COLORS.invalid }}
            />
          ) : null}
          <Line type="monotone" dataKey="prefillSeconds" name="Prefill" stroke={COLORS.current} dot={false} strokeWidth={2} />
          <Line type="monotone" dataKey="decodeSeconds" name="Decode" stroke={COLORS.teal} dot={false} strokeWidth={2} />
          <Line type="monotone" dataKey="totalSeconds" name="Total" stroke={COLORS.plum} dot={false} strokeWidth={2} strokeDasharray="5 3" />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function OutputCostChart({ scenario }: { scenario: Scenario }) {
  const data = generateOutputCostSeries(scenario);
  const isApi = scenario.pricing.mode !== "self-hosted";
  return (
    <ChartCard
      eyebrow="Output economics"
      title="Output length vs cost"
      question="How does response length affect provider and self-hosted cost?"
      summary={
        <>
          Each additional output token is a sequential decode step. Cost rises
          roughly linearly in output length; at{" "}
          <b>{formatTokens(scenario.request.outputTokens)}</b> output the API
          cost is{" "}
          <b>{formatMoney(data.find((d) => d.outputTokens >= scenario.request.outputTokens)?.apiCost ?? 0)}</b>.
        </>
      }
      formula={{
        meaning:
          "Output tokens are billed at the output price and, when self-hosted, occupy sequential GPU decode time.",
        formula:
          "apiOutputCost = outputTokens/1e6 × outputPrice\nselfHosted ∝ decodeMs × gpuHourly / utilization",
        assumptions: [
          "Output generation cannot be parallelised within a single request.",
          "Provider prices are user-editable and synthetic by default.",
        ],
        improve: [
          "Use progressive disclosure or answer-length modes.",
          "Stream partial answers and stop early when sufficient.",
        ],
      }}
    >
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data} margin={chartMargin}>
          <CartesianGrid stroke={COLORS.grid} />
          <XAxis dataKey="outputTokens" tickFormatter={(v) => formatTokens(v as number)} stroke={COLORS.muted} type="number" />
          <YAxis tickFormatter={(v) => formatMoney(v as number)} stroke={COLORS.muted} width={64} />
          <Tooltip
            formatter={(v: number, n: string) => [formatMoney(v), n]}
            labelFormatter={(v) => `${formatTokens(v as number)} output`}
          />
          <Legend />
          <ReferenceLine x={scenario.request.outputTokens} stroke={COLORS.current} strokeDasharray="4 3" label={{ value: "current", fontSize: 10, fill: COLORS.current }} />
          <Line type="monotone" dataKey="apiCost" name="API expected cost" stroke={COLORS.current} dot={false} strokeWidth={2} strokeOpacity={isApi ? 1 : 0.5} />
          <Line type="monotone" dataKey="selfHostedCost" name="Self-hosted allocated" stroke={COLORS.sage} dot={false} strokeWidth={2} strokeOpacity={isApi ? 0.5 : 1} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function CacheSavingsChart({ scenario }: { scenario: Scenario }) {
  const data = generateCacheSeries(scenario);
  const zero = data[0];
  const cur = data.find((d) => d.cacheHitRate >= scenario.request.cacheHitRate);
  const savings = zero && cur ? zero.apiCost - cur.apiCost : 0;

  return (
    <ChartCard
      eyebrow="Caching"
      title="Cache hit rate vs cost & time-to-first-token"
      question="How valuable is stable-prefix reuse?"
      summary={
        <>
          At a <b>{formatPct(scenario.request.cacheHitRate)}</b> hit rate, stable
          prefix reuse saves about <b>{formatMoney(savings)}</b> per request
          versus no cache, and lowers time-to-first-token.
        </>
      }
      formula={{
        meaning:
          "Cached input tokens are billed at the (lower) cached price; fresh tokens at the full price. Higher hit rates shift tokens into the cheaper bucket and cut prefill work.",
        formula:
          "cachedTokens = total × hitRate\nfreshTokens  = total − cachedTokens\ninputCost = fresh/1e6×freshP + cached/1e6×cachedP",
        assumptions: [
          "Cache hit rate applies uniformly to the input prefix.",
          "Cached price is assumed below fresh price.",
        ],
        improve: [
          "Stabilise the system + tool-schema prefix to maximise reuse.",
          "Order context so the static prefix precedes volatile content.",
        ],
      }}
    >
      <ResponsiveContainer width="100%" height={280}>
        <ComposedChart data={data} margin={chartMargin}>
          <CartesianGrid stroke={COLORS.grid} />
          <XAxis dataKey="cacheHitRate" tickFormatter={(v) => formatPct(v as number)} stroke={COLORS.muted} type="number" domain={[0, 1]} />
          <YAxis yAxisId="cost" tickFormatter={(v) => formatMoney(v as number)} stroke={COLORS.muted} width={64} />
          <YAxis yAxisId="ttft" orientation="right" tickFormatter={(v) => `${(v as number).toFixed(1)}s`} stroke={COLORS.muted} />
          <Tooltip
            formatter={(v: number, n: string) => [n.includes("token") ? formatMs((v as number) * 1000) : formatMoney(v), n]}
            labelFormatter={(v) => `${formatPct(v as number)} cache`}
          />
          <Legend />
          <ReferenceLine x={scenario.request.cacheHitRate} stroke={COLORS.current} strokeDasharray="4 3" yAxisId="cost" />
          <Area yAxisId="cost" type="monotone" dataKey="apiCost" name="API cost" stroke={COLORS.current} fill={COLORS.current} fillOpacity={0.08} strokeWidth={2} />
          <Line yAxisId="ttft" type="monotone" dataKey="ttftSeconds" name="Time to first token" stroke={COLORS.caution} dot={false} strokeWidth={2} />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
