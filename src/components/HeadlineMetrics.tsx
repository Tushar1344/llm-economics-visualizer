import type { DerivedMetrics } from "../domain/types";
import {
  computeDelta,
  formatDelta,
  formatGB,
  formatMoney,
  formatMs,
  formatNumber,
  formatRps,
} from "../lib/format";
import { StatusBadge, type BadgeKind } from "./primitives";

interface CardSpec {
  label: string;
  value: string;
  unit?: string;
  current: number;
  baseline?: number;
  /** higher is worse? used to color delta semantically (red = worse) */
  higherIsWorse: boolean;
  cause: string;
  status: { kind: BadgeKind; text: string };
  danger?: boolean;
  warn?: boolean;
}

function MetricCard({ spec }: { spec: CardSpec }) {
  const delta =
    spec.baseline !== undefined
      ? computeDelta(spec.current, spec.baseline)
      : null;
  // Map direction to good/bad coloring.
  let deltaClass = "flat";
  if (delta && delta.direction !== "flat") {
    const worse =
      (delta.direction === "up" && spec.higherIsWorse) ||
      (delta.direction === "down" && !spec.higherIsWorse);
    deltaClass = worse ? "up" : "down";
  }

  return (
    <article
      className={`metric-card ${spec.danger ? "danger" : spec.warn ? "warn" : ""}`}
    >
      <span className="m-label">{spec.label}</span>
      <span className="m-value tnum">
        {spec.value}
        {spec.unit ? <span className="m-unit">{spec.unit}</span> : null}
      </span>
      {delta ? (
        <span className={`m-delta ${deltaClass}`}>
          {formatDelta(delta)} <span style={{ color: "var(--muted-2)" }}>vs base</span>
        </span>
      ) : (
        <StatusBadge kind={spec.status.kind}>{spec.status.text}</StatusBadge>
      )}
      <span className="m-cause">{spec.cause}</span>
    </article>
  );
}

export function HeadlineMetrics({
  metrics,
  baseline,
  modeLabel,
}: {
  metrics: DerivedMetrics;
  baseline?: DerivedMetrics;
  modeLabel: { kind: BadgeKind; text: string };
}) {
  const { cost, latency, throughput, memory } = metrics;

  const specs: CardSpec[] = [
    {
      label: "Estimated cost / request",
      value: formatMoney(cost.expectedCostDollars),
      current: cost.expectedCostDollars,
      baseline: baseline?.cost.expectedCostDollars,
      higherIsWorse: true,
      cause: `${formatNumber(metrics.tokens.totalInputTokens)} in / ${formatNumber(
        metrics.tokens.freshInputTokens,
      )} fresh tokens.`,
      status: modeLabel,
    },
    {
      label: "Worst-case cost",
      value: formatMoney(cost.worstCaseCostDollars),
      current: cost.worstCaseCostDollars,
      baseline: baseline?.cost.worstCaseCostDollars,
      higherIsWorse: true,
      cause: `${cost.worstCaseToExpectedRatio.toFixed(1)}× the expected cost under budget caps.`,
      status: { kind: "estimated", text: "Budget envelope" },
    },
    {
      label: "Total latency (p95)",
      value: formatMs(latency.p95LatencyMs),
      current: latency.p95LatencyMs,
      baseline: baseline?.latency.p95LatencyMs,
      higherIsWorse: true,
      cause: `Service ${formatMs(latency.serviceLatencyMs)}; queue ρ ${latency.offeredLoad.toFixed(2)}.`,
      status: { kind: "estimated", text: "Estimated" },
      warn: latency.isQueueUnstable,
    },
    {
      label: "Throughput",
      value: formatRps(throughput.effectiveThroughputRps),
      current: throughput.effectiveThroughputRps,
      baseline: baseline?.throughput.effectiveThroughputRps,
      higherIsWorse: false,
      cause: `Batch of ${formatNumber(
        memory.maxConcurrencyByMemory,
      )}-feasible; raw ${formatRps(throughput.rawThroughputRps)}.`,
      status: { kind: "estimated", text: "Estimated" },
    },
    {
      label: "Max concurrency",
      value: formatNumber(memory.maxConcurrencyByMemory),
      unit: "req",
      current: memory.maxConcurrencyByMemory,
      baseline: baseline?.memory.maxConcurrencyByMemory,
      higherIsWorse: false,
      cause: `${formatGB(memory.kvMemoryPerRequestGB)} KV per active request.`,
      status: { kind: "estimated", text: "Memory-feasible" },
    },
    {
      label: "GPU memory used",
      value: formatGB(memory.totalMemoryGB),
      current: memory.totalMemoryGB,
      baseline: baseline?.memory.totalMemoryGB,
      higherIsWorse: true,
      cause: memory.isOom
        ? "Exceeds available GPU memory (OOM)."
        : `${formatGB(memory.memoryHeadroomGB)} headroom of ${formatGB(memory.totalGpuMemoryGB)}.`,
      status: { kind: memory.isOom ? "danger" : "estimated", text: memory.isOom ? "OOM" : "Estimated" },
      danger: memory.isOom,
    },
  ];

  return (
    <section className="metrics-grid" aria-label="Headline metrics">
      {specs.map((s) => (
        <MetricCard key={s.label} spec={s} />
      ))}
    </section>
  );
}
