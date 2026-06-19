import { useMemo, useState } from "react";
import { useStore } from "../state/store";
import { deriveMetrics } from "../domain";
import type { Scenario } from "../domain/types";
import { SERIES } from "../lib/theme";
import {
  formatGB,
  formatMoney,
  formatMs,
  formatNumber,
  formatPct,
  formatRps,
} from "../lib/format";

type SortKey =
  | "name"
  | "expected"
  | "worst"
  | "p95"
  | "throughput"
  | "concurrency"
  | "success"
  | "perSuccess"
  | "headroom";

interface Row {
  id: string;
  name: string;
  color: string;
  expected: number;
  worst: number;
  p95: number;
  throughput: number;
  concurrency: number;
  success: number;
  perSuccess: number;
  headroom: number;
}

function toRow(scenario: Scenario, color: string): Row {
  const m = deriveMetrics(scenario);
  return {
    id: scenario.id,
    name: scenario.name,
    color,
    expected: m.cost.expectedCostDollars,
    worst: m.cost.worstCaseCostDollars,
    p95: m.latency.p95LatencyMs,
    throughput: m.throughput.effectiveThroughputRps,
    concurrency: m.memory.maxConcurrencyByMemory,
    success: m.cost.successProbability,
    perSuccess: m.cost.costPerSuccessfulTaskDollars,
    headroom: m.memory.memoryHeadroomGB,
  };
}

export function ScenarioCompare() {
  const { state, dispatch } = useStore();
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({
    key: "expected",
    dir: 1,
  });

  const rows = useMemo(() => {
    const list: Row[] = [
      toRow(state.currentScenario, SERIES[0]),
    ];
    if (state.baselineScenario) {
      list.push(toRow(state.baselineScenario, "#7a8896"));
    }
    state.comparedScenarios.forEach((sc, i) => {
      list.push(toRow(sc, SERIES[(i + 1) % SERIES.length]));
    });
    return list;
  }, [state.currentScenario, state.baselineScenario, state.comparedScenarios]);

  const sorted = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      if (typeof av === "string" || typeof bv === "string") {
        return String(av).localeCompare(String(bv)) * sort.dir;
      }
      return (av - bv) * sort.dir;
    });
    return copy;
  }, [rows, sort]);

  const head = (key: SortKey, label: string) => (
    <th
      onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : 1 }))}
      aria-sort={sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}
      role="columnheader"
    >
      {label}
      {sort.key === key ? (sort.dir === 1 ? " ↑" : " ↓") : ""}
    </th>
  );

  return (
    <div>
      <div className="pin-row">
        {state.comparedScenarios.length === 0 ? (
          <span style={{ color: "var(--muted)", fontSize: 13 }}>
            No pinned scenarios yet. Use “Compare +” in the header to pin up to
            four (the current scenario and any pinned baseline are always shown).
          </span>
        ) : (
          state.comparedScenarios.map((sc) => (
            <span className="pin-chip" key={sc.id}>
              {sc.name}
              <button
                className="x"
                aria-label={`Remove ${sc.name}`}
                onClick={() => dispatch({ type: "removeComparison", id: sc.id })}
              >
                ✕
              </button>
            </span>
          ))
        )}
        {state.comparedScenarios.length > 0 ? (
          <button className="btn" onClick={() => dispatch({ type: "clearComparisons" })}>
            Clear all
          </button>
        ) : null}
      </div>

      <div style={{ overflowX: "auto" }}>
        <table className="cmp-table">
          <thead>
            <tr>
              {head("name", "Scenario")}
              {head("expected", "Expected $")}
              {head("worst", "Worst-case $")}
              {head("p95", "p95")}
              {head("throughput", "Throughput")}
              {head("concurrency", "Max conc.")}
              {head("success", "Success")}
              {head("perSuccess", "$/success")}
              {head("headroom", "Mem headroom")}
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.id}>
                <td className="scn-name">
                  <span className="swatch" style={{ background: r.color }} />
                  {r.name}
                </td>
                <td>{formatMoney(r.expected)}</td>
                <td>{formatMoney(r.worst)}</td>
                <td>{formatMs(r.p95)}</td>
                <td>{formatRps(r.throughput)}</td>
                <td>{formatNumber(r.concurrency)}</td>
                <td>{formatPct(r.success)}</td>
                <td>{formatMoney(r.perSuccess)}</td>
                <td style={{ color: r.headroom < 0 ? "var(--red)" : undefined }}>
                  {formatGB(r.headroom)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="chart-summary">
        <b>No automatic winner.</b> Sort by the metric that matches your
        objective — a strategy that wins on expected cost may lose on worst-case
        cost or tail latency.
      </p>
    </div>
  );
}
