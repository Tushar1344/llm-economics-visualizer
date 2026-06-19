import { useEffect } from "react";
import { useStore } from "../state/store";
import { Segmented } from "./primitives";
import type { CalibrationMode } from "../domain/types";

const COEFFICIENTS: { k: string; v: string }[] = [
  { k: "Bytes/weight — FP16/BF16", v: "2" },
  { k: "Bytes/weight — INT8/FP8", v: "1" },
  { k: "Bytes/weight — INT4", v: "0.5" },
  { k: "KV bytes/token", v: "2 × layers × kvHeads × headDim × kvBytes" },
  { k: "Flash attention coefficient", v: "0.55 × n² (same exponent)" },
  { k: "Sliding-window coefficient", v: "0.8 × n × min(n,w)" },
  { k: "Linear-attention proxy", v: "20 × n" },
  { k: "Batch efficiency", v: "1 + 2.2 × (1 − e^(−(b−1)/8))" },
  { k: "Prefill pressure exponent", v: "0.35" },
  { k: "Parameter penalty exponent", v: "0.75 (ref 7B active)" },
  { k: "Decode live-context alpha", v: "1 / 120,000 per token" },
  { k: "Queue multiplier", v: "1 / max(1−ρ, 0.02)" },
  { k: "p50 / p95 / p99 factors", v: "0.15 / 0.65 / 1.20 × qMult" },
  { k: "KV residency default", v: "input + output/2 (expected half)" },
  { k: "Quality proxy", v: "0.45 + 0.45·(1−e^(−k/6)) − 0.0006·max(0,k−16)²" },
];

const GLOSSARY: { term: string; def: string }[] = [
  { term: "Prefill", def: "Parallel processing of the full input prompt before generation begins." },
  { term: "Decode", def: "Sequential, token-by-token generation of the output." },
  { term: "KV cache", def: "Per-token key/value memory held for every active sequence; grows with context × concurrency." },
  { term: "Active vs total parameters", def: "Active drives per-token compute; total drives weight memory and deployment." },
  { term: "Normalized attention work", def: "A relative compute proxy by attention mode. NOT a provider invoice." },
  { term: "Offered load ρ", def: "Arrival rate ÷ max service rate. ρ ≥ 1 is unstable." },
  { term: "Worst-case envelope", def: "Cost if every hard budget cap is hit simultaneously." },
  { term: "Cost per successful task", def: "Expected cost ÷ success probability — prices failure and retries." },
];

export function AssumptionDrawer() {
  const { state, dispatch } = useStore();
  const open = state.ui.drawerOpen;
  const mode = state.currentScenario.mode;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dispatch({ type: "setUi", patch: { drawerOpen: false } });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, dispatch]);

  if (!open) return null;

  return (
    <>
      <div
        className="drawer-backdrop"
        onClick={() => dispatch({ type: "setUi", patch: { drawerOpen: false } })}
      />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Assumptions and calibration">
        <div className="drawer-head">
          <div>
            <p className="eyebrow" style={{ margin: 0 }}>
              Transparency
            </p>
            <h3 style={{ margin: "2px 0 0", fontFamily: "var(--serif)", fontWeight: 400 }}>
              Assumptions &amp; calibration
            </h3>
          </div>
          <button className="btn" onClick={() => dispatch({ type: "setUi", patch: { drawerOpen: false } })}>
            Close
          </button>
        </div>

        <div className="drawer-body">
          <p className="callout warn">
            <span className="callout-label">Read this first</span>
            This is an educational economic model, not a benchmark. Every number
            is illustrative unless you switch to calibrated mode and enter your
            own measurements. It does not predict a specific vendor, GPU, or
            answer quality.
          </p>

          <div>
            <p className="label-mono" style={{ marginBottom: 8 }}>
              Calibration mode
            </p>
            <Segmented<CalibrationMode>
              ariaLabel="Calibration mode"
              value={mode}
              onChange={(v) => dispatch({ type: "setCalibrationMode", mode: v })}
              options={[
                { value: "illustrative", label: "Illustrative" },
                { value: "preset", label: "Preset" },
                { value: "calibrated", label: "Calibrated" },
              ]}
            />
            <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 8 }}>
              {mode === "calibrated"
                ? "Calibrated: results are labelled “calibrated estimate”. Enter observed prefill/decode rates in the serving controls to anchor the model."
                : "Switch to calibrated and supply observed measurements to relabel every result as a calibrated estimate."}
            </p>
          </div>

          <div>
            <p className="label-mono" style={{ marginBottom: 8 }}>
              Synthetic coefficients
            </p>
            {COEFFICIENTS.map((c) => (
              <div className="assumption-row" key={c.k}>
                <span className="k">{c.k}</span>
                <span className="v">{c.v}</span>
              </div>
            ))}
          </div>

          <div>
            <p className="label-mono" style={{ marginBottom: 8 }}>
              Formula glossary
            </p>
            {GLOSSARY.map((g) => (
              <div key={g.term} style={{ marginBottom: 10 }}>
                <strong style={{ fontSize: 13 }}>{g.term}</strong>
                <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "var(--muted)" }}>{g.def}</p>
              </div>
            ))}
          </div>

          <div>
            <p className="label-mono" style={{ marginBottom: 8 }}>
              Interpretation warnings
            </p>
            <ul style={{ fontSize: 12.5, color: "var(--ink-soft)", paddingLeft: 18, margin: 0 }}>
              <li>Provider API prices are not inherently quadratic in context.</li>
              <li>FlashAttention is a constant-factor improvement, not sub-quadratic.</li>
              <li>The quality proxy is not measured accuracy.</li>
              <li>Percentile latencies are pedagogical, not queueing guarantees.</li>
              <li>MoE active-parameter cost ≠ a dense model of the same active size.</li>
            </ul>
          </div>
        </div>
      </aside>
    </>
  );
}
