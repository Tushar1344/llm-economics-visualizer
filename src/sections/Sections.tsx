import type { CausalLine } from "../domain/explanation";
import type { DerivedMetrics, Scenario } from "../domain/types";
import type { SectionId, AxisScale } from "../state/store";
import { HeadlineMetrics } from "../components/HeadlineMetrics";
import { CausalExplanation } from "../components/CausalExplanation";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { Reveal } from "../components/primitives";
import {
  TokenCompositionChart,
  ContextLatencyChart,
  OutputCostChart,
  CacheSavingsChart,
} from "../components/charts/RequestCharts";
import {
  BatchThroughputChart,
  BatchFrontierChart,
  ConcurrencyChart,
  TailLatencyChart,
} from "../components/charts/ServingCharts";
import { KvHeatmapChart } from "../components/charts/KvHeatmap";
import {
  AttentionScalingChart,
  ParamMemoryChart,
  ActiveParamScatterChart,
} from "../components/charts/ArchitectureCharts";
import {
  ToolAmplificationChart,
  RetrievalQualityChart,
} from "../components/charts/RagAgentCharts";
import {
  ExpectedVsWorstChart,
  CostPerSuccessChart,
  BudgetPanel,
} from "../components/charts/PredictabilityCharts";
import { ScenarioCompare } from "../components/ScenarioCompare";

interface Props {
  section: SectionId;
  scenario: Scenario;
  metrics: DerivedMetrics;
  baselineMetrics?: DerivedMetrics;
  causalLines: CausalLine[];
  ui: { contextAxisScale: AxisScale; paramAxisScale: AxisScale };
  setContextScale: (s: AxisScale) => void;
  modeLabel: { kind: "estimated" | "synthetic" | "calibrated"; text: string };
}

function Head({ title, lead }: { title: string; lead: string }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      <p>{lead}</p>
    </div>
  );
}

export function Sections(props: Props) {
  const {
    section,
    scenario,
    metrics,
    baselineMetrics,
    causalLines,
    ui,
    setContextScale,
    modeLabel,
  } = props;

  if (section === "overview") {
    return (
      <div className="content">
        <Head
          title="Overview"
          lead="A change to one knob ripples through token work, memory, concurrency, queueing and cost. The headline cards and the causal note below update together."
        />
        <HeadlineMetrics metrics={metrics} baseline={baselineMetrics} modeLabel={modeLabel} />
        <CausalExplanation lines={causalLines} />
        <ErrorBoundary label="Token composition">
          <TokenCompositionChart scenario={scenario} />
        </ErrorBoundary>
        <ErrorBoundary label="Context vs latency">
          <ContextLatencyChart scenario={scenario} scale={ui.contextAxisScale} onScale={setContextScale} />
        </ErrorBoundary>
        <Reveal className="callout tip">
          <span className="callout-label">North-star interaction</span>
          Move the History slider from a few thousand to 128k tokens and watch
          prefill, KV memory, max concurrency and p95 latency move in lockstep —
          the app proposes retrieval, summaries or a bounded window in response.
        </Reveal>
      </div>
    );
  }

  if (section === "request") {
    return (
      <div className="content">
        <Head
          title="Request economics"
          lead="Separate what fills the context from what the model must generate. Prompt prefill and sequential decode behave very differently."
        />
        <HeadlineMetrics metrics={metrics} baseline={baselineMetrics} modeLabel={modeLabel} />
        <ErrorBoundary label="Token composition">
          <TokenCompositionChart scenario={scenario} />
        </ErrorBoundary>
        <ErrorBoundary label="Context vs latency">
          <ContextLatencyChart scenario={scenario} scale={ui.contextAxisScale} onScale={setContextScale} />
        </ErrorBoundary>
        <div className="chart-grid-2">
          <ErrorBoundary label="Output cost">
            <OutputCostChart scenario={scenario} />
          </ErrorBoundary>
          <ErrorBoundary label="Cache savings">
            <CacheSavingsChart scenario={scenario} />
          </ErrorBoundary>
        </div>
      </div>
    );
  }

  if (section === "serving") {
    return (
      <div className="content">
        <Head
          title="Serving economics"
          lead="Batch size trades latency for throughput, and context × concurrency multiply in KV memory. Tail latency turns nonlinear near saturation."
        />
        <HeadlineMetrics metrics={metrics} baseline={baselineMetrics} modeLabel={modeLabel} />
        <ErrorBoundary label="KV heatmap">
          <KvHeatmapChart scenario={scenario} />
        </ErrorBoundary>
        <div className="chart-grid-2">
          <ErrorBoundary label="Batch throughput">
            <BatchThroughputChart scenario={scenario} />
          </ErrorBoundary>
          <ErrorBoundary label="Batch frontier">
            <BatchFrontierChart scenario={scenario} />
          </ErrorBoundary>
        </div>
        <div className="chart-grid-2">
          <ErrorBoundary label="Concurrency curve">
            <ConcurrencyChart scenario={scenario} scale={ui.contextAxisScale} onScale={setContextScale} />
          </ErrorBoundary>
          <ErrorBoundary label="Tail latency">
            <TailLatencyChart scenario={scenario} />
          </ErrorBoundary>
        </div>
      </div>
    );
  }

  if (section === "architecture") {
    return (
      <div className="content">
        <Head
          title="Architecture"
          lead="Active parameters drive per-token compute; total parameters drive memory. Attention strategies decide how work scales with sequence length."
        />
        <HeadlineMetrics metrics={metrics} baseline={baselineMetrics} modeLabel={modeLabel} />
        <ErrorBoundary label="Attention scaling">
          <AttentionScalingChart scenario={scenario} />
        </ErrorBoundary>
        <div className="chart-grid-2">
          <ErrorBoundary label="Parameter memory">
            <ParamMemoryChart scenario={scenario} />
          </ErrorBoundary>
          <ErrorBoundary label="Active vs total parameters">
            <ActiveParamScatterChart scenario={scenario} />
          </ErrorBoundary>
        </div>
        <Reveal className="callout">
          <span className="callout-label">Dense vs MoE</span>
          Weight memory follows total parameters, while per-token compute follows
          active parameters. MoE separates the two — but a routing / interconnect
          penalty means it is not equivalent to a dense model with the same
          active-parameter count.
        </Reveal>
      </div>
    );
  }

  if (section === "rag-agents") {
    return (
      <div className="content">
        <Head
          title="RAG & agents"
          lead="Retrieval can make query-time model cost sublinear in corpus size, while tools and retries amplify cost and latency multiplicatively. Hard caps make agents predictable."
        />
        <HeadlineMetrics metrics={metrics} baseline={baselineMetrics} modeLabel={modeLabel} />
        <ErrorBoundary label="Tool amplification">
          <ToolAmplificationChart scenario={scenario} />
        </ErrorBoundary>
        <ErrorBoundary label="Retrieval quality">
          <RetrievalQualityChart scenario={scenario} />
        </ErrorBoundary>
        <ErrorBoundary label="Budget panel">
          <BudgetPanel metrics={metrics} scenario={scenario} />
        </ErrorBoundary>
      </div>
    );
  }

  if (section === "predictability") {
    return (
      <div className="content">
        <Head
          title="Predictability"
          lead="Averages hide tail risk. Compare expected against worst-case cost, and rank routing strategies by cost per successful task — not cost per token."
        />
        <HeadlineMetrics metrics={metrics} baseline={baselineMetrics} modeLabel={modeLabel} />
        <div className="chart-grid-2">
          <ErrorBoundary label="Expected vs worst-case">
            <ExpectedVsWorstChart scenario={scenario} />
          </ErrorBoundary>
          <ErrorBoundary label="Cost per success">
            <CostPerSuccessChart scenario={scenario} />
          </ErrorBoundary>
        </div>
        <ErrorBoundary label="Budget panel">
          <BudgetPanel metrics={metrics} scenario={scenario} />
        </ErrorBoundary>
      </div>
    );
  }

  if (section === "compare") {
    return (
      <div className="content">
        <Head
          title="Compare scenarios"
          lead="Pin up to four scenarios alongside the current one and any baseline. Sort by the metric that matches your objective — there is no automatic winner."
        />
        <ErrorBoundary label="Comparison table">
          <section className="chart-card">
            <ScenarioCompare />
          </section>
        </ErrorBoundary>
      </div>
    );
  }

  // assumptions
  return (
    <div className="content prose">
      <Head
        title="Assumptions"
        lead="The simulator is a transparent model, not an oracle. Open the full assumptions drawer from the header for every coefficient, the formula glossary, and calibration mode."
      />
      <Reveal className="callout warn">
        <span className="callout-label">Persistent reminder</span>
        All defaults are synthetic and illustrative. Results are labelled
        estimated, normalized or proxy. Provider billing is not inherently
        quadratic, FlashAttention is not sub-quadratic, and the quality proxy is
        not accuracy.
      </Reveal>
      <section className="chart-card">
        <p className="eyebrow">How to read every chart</p>
        <p style={{ color: "var(--ink-soft)" }}>
          Each chart states the question it answers, marks the current scenario
          and any pinned baseline, flags invalid/OOM regions, and exposes its
          formula and assumptions under “Formula &amp; assumptions”. Use the
          Assumptions button in the header for the full coefficient table,
          glossary, and to switch into calibrated mode.
        </p>
      </section>
    </div>
  );
}
