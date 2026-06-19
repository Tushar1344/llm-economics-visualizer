import { useMemo } from "react";
import { ChartCard } from "../ChartCard";
import { generateKvHeatmap } from "../../domain";
import type { Scenario } from "../../domain/types";
import { formatTokens } from "../../lib/format";

const BAND_CLASS: Record<string, string> = {
  safe: "heat-safe",
  caution: "heat-caution",
  critical: "heat-critical",
  oom: "heat-oom",
};

export function KvHeatmapChart({ scenario }: { scenario: Scenario }) {
  const cells = useMemo(() => generateKvHeatmap(scenario), [scenario]);

  const contexts = useMemo(
    () => [...new Set(cells.map((c) => c.contextTokens))].sort((a, b) => a - b),
    [cells],
  );
  const concurrencies = useMemo(
    () => [...new Set(cells.map((c) => c.concurrency))].sort((a, b) => b - a),
    [cells],
  );

  const get = (ctx: number, conc: number) =>
    cells.find((c) => c.contextTokens === ctx && c.concurrency === conc);

  const oomCount = cells.filter((c) => c.band === "oom").length;
  const safeCount = cells.filter((c) => c.band === "safe").length;

  return (
    <ChartCard
      eyebrow="Memory feasibility"
      title="KV-cache pressure heatmap"
      question="Which context × concurrency combinations fit in GPU memory?"
      summary={
        <>
          {safeCount} of {cells.length} cells are safe (&lt;70% memory) and{" "}
          {oomCount} are out-of-memory. Context length and concurrency multiply
          in KV cost, so the infeasible region grows toward the bottom-right.
        </>
      }
      formula={{
        meaning:
          "Each cell sums model weights, reserved runtime memory, and KV cache (context × concurrency) as a fraction of total GPU memory.",
        formula:
          "kvPerReq = liveTokens × 2 × layers × kvHeads × headDim × kvBytes / 1e9\ntotal = weights + reserved + kvPerReq × concurrency\nfraction = total / (numGpus × memPerGpu)",
        assumptions: [
          "Live tokens use the expected half-output residency default.",
          "KV allocation overhead multiplier is applied per request.",
        ],
        improve: [
          "Lower KV precision (FP8/INT8) or use GQA/MQA to shrink KV per token.",
          "Cap context with retrieval or sliding-window attention.",
        ],
      }}
    >
      <div className="heatmap" role="img" aria-label="KV cache memory feasibility heatmap by context length and concurrency">
        <table>
          <thead>
            <tr>
              <th className="row-h">conc \ ctx</th>
              {contexts.map((c) => (
                <th key={c}>{formatTokens(c)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {concurrencies.map((conc) => (
              <tr key={conc}>
                <th className="row-h">{conc}</th>
                {contexts.map((ctx) => {
                  const cell = get(ctx, conc);
                  if (!cell) return <td key={ctx} />;
                  const pctTxt = `${Math.round(cell.fraction * 100)}%`;
                  return (
                    <td
                      key={ctx}
                      className={BAND_CLASS[cell.band]}
                      title={`ctx ${formatTokens(ctx)}, ${conc} req → ${pctTxt} of GPU memory (${cell.band})`}
                      aria-label={`context ${formatTokens(ctx)}, concurrency ${conc}: ${pctTxt} memory, ${cell.band}`}
                    >
                      {cell.band === "oom" ? "" : pctTxt}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="heatmap-legend">
        <span><span className="sw heat-safe" />Safe &lt;70%</span>
        <span><span className="sw heat-caution" />Caution 70–90%</span>
        <span><span className="sw heat-critical" />Critical 90–100%</span>
        <span><span className="sw heat-oom" />OOM &gt;100% (✕)</span>
      </div>
    </ChartCard>
  );
}
