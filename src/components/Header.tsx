import { useRef, useState } from "react";
import { useStore } from "../state/store";
import { PRESETS } from "../data/presets";
import { validateScenario } from "../domain";

export function Header() {
  const { state, dispatch } = useStore();
  const s = state.currentScenario;
  const fileRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const matchingPreset = PRESETS.find((p) => p.scenario.id === s.id);

  const onExport = () => {
    const blob = new Blob([JSON.stringify(s, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${s.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onImportFile = async (file: File) => {
    setImportError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const result = validateScenario(parsed);
      if (!result.ok || !result.scenario) {
        setImportError(result.problems.slice(0, 3).join("; "));
        return;
      }
      dispatch({ type: "loadScenario", scenario: result.scenario });
    } catch (err) {
      setImportError(
        err instanceof Error ? `Invalid JSON: ${err.message}` : "Invalid file",
      );
    }
  };

  return (
    <header className="app-header">
      <div className="brand">
        <span className="brand-mark" aria-hidden>
          Σ$
        </span>
        <div>
          <div className="brand-title">LLM Economics Visualizer</div>
          <div className="brand-sub">interactive economic simulator</div>
        </div>
      </div>

      <div className="header-spacer" />

      <div className="header-actions">
        <span
          className="synthetic-badge"
          title="All defaults are synthetic and illustrative — not vendor benchmarks."
        >
          <span className="dot" aria-hidden />
          {s.mode === "calibrated" ? "calibrated" : "synthetic data"}
        </span>

        <label className="label-mono" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          Scenario
          <select
            aria-label="Select preset scenario"
            value={matchingPreset?.scenario.id ?? ""}
            onChange={(e) => {
              const preset = PRESETS.find((p) => p.scenario.id === e.target.value);
              if (preset) dispatch({ type: "applyPreset", presetId: preset.id });
            }}
            style={{ width: 200 }}
          >
            {!matchingPreset ? <option value="">{s.name}</option> : null}
            {PRESETS.map((p) => (
              <option key={p.id} value={p.scenario.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>

        <button className="btn" onClick={() => dispatch({ type: "resetScenario" })}>
          Reset
        </button>
        <button className="btn" onClick={() => dispatch({ type: "duplicateScenario" })}>
          Duplicate
        </button>
        <button
          className="btn"
          onClick={() => dispatch({ type: "pinBaseline" })}
          title="Pin current scenario as the baseline comparison"
        >
          {state.baselineScenario ? "Re-pin baseline" : "Pin baseline"}
        </button>
        <button
          className="btn"
          onClick={() => dispatch({ type: "addComparison" })}
          disabled={state.comparedScenarios.length >= 4}
          title="Add current scenario to comparison (max 4)"
        >
          Compare +
        </button>
        <button className="btn" onClick={onExport}>
          Export
        </button>
        <button className="btn" onClick={() => fileRef.current?.click()}>
          Import
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          style={{ display: "none" }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void onImportFile(f);
            e.target.value = "";
          }}
        />
        <button
          className="btn primary"
          onClick={() => dispatch({ type: "setUi", patch: { drawerOpen: true } })}
        >
          Assumptions
        </button>
      </div>

      {importError ? (
        <div
          role="alert"
          style={{
            position: "absolute",
            top: 60,
            right: 22,
            background: "var(--red-bg)",
            border: "1px solid var(--red)",
            borderRadius: 6,
            padding: "8px 12px",
            fontSize: 12,
            color: "var(--red)",
            maxWidth: 360,
            zIndex: 50,
          }}
        >
          Import failed — {importError}{" "}
          <button className="x" style={{ border: "none", background: "none", cursor: "pointer" }} onClick={() => setImportError(null)}>
            ✕
          </button>
        </div>
      ) : null}
    </header>
  );
}
