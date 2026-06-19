import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartCard } from "../ChartCard";
import { COLORS, chartMargin } from "../../lib/theme";
import { formatMoney, formatMs, formatNumber, formatPct } from "../../lib/format";
import {
  costMetrics,
  generateExpectedVsWorst,
  generateRoutingComparison,
} from "../../domain";
import type { DerivedMetrics, Scenario } from "../../domain/types";

export function ExpectedVsWorstChart({ scenario }: { scenario: Scenario }) {
  const data = generateExpectedVsWorst(scenario);
  const c = costMetrics(scenario);
  return (
    <ChartCard
      eyebrow="Predictability"
      title="Expected vs worst-case cost"
      question="How much cost uncertainty remains?"
      summary={
        <>
          Expected cost is{" "}
          <b>{formatMoney(c.expectedCostDollars)}</b>; the worst-case envelope
          under hard budgets is <b>{formatMoney(c.worstCaseCostDollars)}</b> — a{" "}
          <b>{c.worstCaseToExpectedRatio.toFixed(1)}×</b> ratio. A wide ratio
          signals that budgets, not averages, govern predictability.
        </>
      }
      formula={{
        meaning:
          "Expected cost uses probabilistic steps/retries; worst-case uses hard request budgets (max tokens, tool calls, retries). Worst-case is always ≥ expected.",
        formula:
          "worstCase = maxIn/1e6·inP + maxOut/1e6·outP\n  + maxTools·toolCost ; ×(1+maxRetries)",
        assumptions: [
          "Budgets are user-set caps; worst-case assumes all caps hit.",
          "Expected uses capped geometric step / retry expectations.",
        ],
        improve: [
          "Tighten budgets to compress the worst-case envelope.",
          "Add early-termination rules to lower expected steps.",
        ],
      }}
    >
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data} margin={chartMargin}>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="category" stroke={COLORS.muted} />
          <YAxis tickFormatter={(v) => formatMoney(v as number)} stroke={COLORS.muted} width={64} />
          <Tooltip formatter={(v: number, n: string) => [formatMoney(v), n]} />
          <Legend />
          <Bar dataKey="expected" name="Expected" fill={COLORS.current} />
          <Bar dataKey="worstCase" name="Worst-case" fill={COLORS.caution} fillOpacity={0.55} stroke={COLORS.caution} strokeDasharray="3 2" />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function CostPerSuccessChart({ scenario }: { scenario: Scenario }) {
  const data = generateRoutingComparison(scenario);
  const best = data.reduce((a, b) => (b.costPerSuccess < a.costPerSuccess ? b : a));
  return (
    <ChartCard
      eyebrow="Predictability"
      title="Cost per successful task"
      question="Which routing strategy is economically best after failure?"
      summary={
        <>
          Ranking models by raw cost can invert once failure is priced in. Here
          the lowest cost-per-success strategy is <b>{best.strategy}</b> at{" "}
          <b>{formatMoney(best.costPerSuccess)}</b> ({formatPct(best.successProbability)}{" "}
          success). "Always small" is cheap per call but pays in retries.
        </>
      }
      formula={{
        meaning:
          "Fallback routing: expected cost accumulates each stage weighted by the prior stage's failure probability. Cost per success divides by overall success probability.",
        formula:
          "E[cost] = cS + pS·cM + pS·pM·cL\nsuccess = 1 − ∏ failProb\ncostPerSuccess = E[cost] / success",
        assumptions: [
          "Small/medium/large costs are scaled from the current scenario.",
          "Failure probabilities are illustrative defaults.",
        ],
        improve: [
          "Route cheap-first with a strong verifier to catch failures early.",
          "Measure real failure rates and replace the synthetic ones.",
        ],
      }}
    >
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} margin={{ ...chartMargin, bottom: 20 }}>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="strategy" stroke={COLORS.muted} angle={-12} textAnchor="end" height={50} interval={0} fontSize={11} />
          <YAxis tickFormatter={(v) => formatMoney(v as number)} stroke={COLORS.muted} width={64} />
          <Tooltip
            formatter={(v: number, n: string) => [n.includes("success") ? formatPct(v) : formatMoney(v), n]}
          />
          <Bar dataKey="costPerSuccess" name="Cost / successful task">
            {data.map((d) => (
              <Cell key={d.strategy} fill={d.strategy === best.strategy ? COLORS.improve : COLORS.current} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function BudgetPanel({
  metrics,
  scenario,
}: {
  metrics: DerivedMetrics;
  scenario: Scenario;
}) {
  const { violations, recommendedAction } = metrics.budgets;
  const ok = violations.length === 0;
  return (
    <section className={`chart-card`} aria-label="Budget status">
      <div className="chart-head">
        <div>
          <p className="eyebrow">Predictability</p>
          <h3>Budget status &amp; graceful degradation</h3>
          <p className="q">Does the current scenario respect its hard budgets?</p>
        </div>
        <span className={`status-badge ${ok ? "calibrated" : "danger"}`}>
          {ok ? "Within budget" : `${violations.length} violation${violations.length > 1 ? "s" : ""}`}
        </span>
      </div>
      {ok ? (
        <p className="callout tip">
          <span className="callout-label">All clear</span>
          The scenario stays within input, output, tool, latency and cost
          budgets. Worst-case cost is {formatMoney(metrics.cost.worstCaseCostDollars)}.
        </p>
      ) : (
        <>
          <table className="cmp-table" style={{ marginBottom: 12 }}>
            <thead>
              <tr>
                <th>Budget</th>
                <th>Current</th>
                <th>Limit</th>
              </tr>
            </thead>
            <tbody>
              {violations.map((v) => (
                <tr key={v.field}>
                  <td className="scn-name">{v.label}</td>
                  <td style={{ color: "var(--red)" }}>
                    {v.unit === "$" ? formatMoney(v.current) : v.unit === "ms" ? formatMs(v.current) : `${formatNumber(v.current)} ${v.unit}`}
                  </td>
                  <td>
                    {v.unit === "$" ? formatMoney(v.limit) : v.unit === "ms" ? formatMs(v.limit) : `${formatNumber(v.limit)} ${v.unit}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="callout warn">
            <span className="callout-label">
              Degradation policy · {scenario.budgets.degradationPolicy}
            </span>
            {recommendedAction}
          </p>
        </>
      )}
    </section>
  );
}
