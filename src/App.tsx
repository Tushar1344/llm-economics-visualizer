import { useEffect, useMemo, useRef } from "react";
import { ScenarioProvider, useStore, type AxisScale } from "./state/store";
import { deriveMetrics, explainChange } from "./domain";
import { Header } from "./components/Header";
import { Navigation } from "./components/Navigation";
import { ControlRail } from "./components/ControlRail";
import { AssumptionDrawer } from "./components/AssumptionDrawer";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Sections } from "./sections/Sections";

function Shell() {
  const { state, dispatch } = useStore();
  const scenario = state.currentScenario;

  const metrics = useMemo(() => deriveMetrics(scenario), [scenario]);
  const baselineMetrics = useMemo(
    () => (state.baselineScenario ? deriveMetrics(state.baselineScenario) : undefined),
    [state.baselineScenario],
  );

  // Deterministic causal explanation: compare the metrics before this change to
  // the metrics after it. prevRef holds the previous scenario until the effect
  // commits the new one.
  const prevRef = useRef(scenario);
  const causalLines = useMemo(
    () => explainChange(deriveMetrics(prevRef.current), metrics),
    [metrics],
  );
  useEffect(() => {
    prevRef.current = scenario;
  }, [scenario]);

  const modeLabel =
    scenario.mode === "calibrated"
      ? ({ kind: "calibrated", text: "Calibrated estimate" } as const)
      : ({ kind: "synthetic", text: "Synthetic" } as const);

  const setContextScale = (s: AxisScale) =>
    dispatch({ type: "setUi", patch: { contextAxisScale: s } });

  return (
    <div className="app-shell">
      <Header />
      <Navigation />
      <main className="app-main">
        <ErrorBoundary
          label="Controls"
          onReset={() => dispatch({ type: "resetScenario" })}
        >
          <ControlRail />
        </ErrorBoundary>
        <ErrorBoundary
          label="Main content"
          onReset={() => dispatch({ type: "resetScenario" })}
        >
          <Sections
            section={state.ui.activeSection}
            scenario={scenario}
            metrics={metrics}
            baselineMetrics={baselineMetrics}
            causalLines={causalLines}
            ui={{
              contextAxisScale: state.ui.contextAxisScale,
              paramAxisScale: state.ui.paramAxisScale,
            }}
            setContextScale={setContextScale}
            modeLabel={modeLabel}
          />
        </ErrorBoundary>
      </main>
      <AssumptionDrawer />
    </div>
  );
}

export function App() {
  return (
    <ScenarioProvider>
      <Shell />
    </ScenarioProvider>
  );
}
