import type { CausalLine } from "../domain/explanation";

export function CausalExplanation({ lines }: { lines: CausalLine[] }) {
  return (
    <div className="causal" aria-live="polite">
      <div className="causal-head">
        <p className="eyebrow" style={{ margin: 0 }}>
          What changed
        </p>
        <span className="label-mono">deterministic · rule-based</span>
      </div>
      <ul>
        {lines.map((l, i) => (
          <li key={i} className={l.tone}>
            <span className="pip" aria-hidden />
            <span>{l.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
