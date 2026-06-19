import type { ReactNode } from "react";
import { useReveal } from "../hooks/useReveal";

export interface FormulaDoc {
  meaning: string;
  formula: string;
  assumptions: string[];
  improve: string[];
}

export function ChartCard({
  eyebrow,
  title,
  question,
  toolbar,
  children,
  summary,
  warning,
  formula,
}: {
  eyebrow?: string;
  title: string;
  question: string;
  toolbar?: ReactNode;
  children: ReactNode;
  /** Accessible text summary of the chart (read by screen readers). */
  summary: ReactNode;
  warning?: ReactNode;
  formula?: FormulaDoc;
}) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <section className="chart-card reveal" ref={ref as never}>
      <div className="chart-head">
        <div>
          {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
          <h3>{title}</h3>
          <p className="q">{question}</p>
        </div>
        {toolbar ? <div className="chart-toolbar">{toolbar}</div> : null}
      </div>

      <div className="chart-body">{children}</div>

      <p className="chart-summary" role="note">
        <b>Summary. </b>
        {summary}
      </p>

      {warning ? <p className="warn-note">{warning}</p> : null}

      {formula ? (
        <details className="disclosure">
          <summary>Formula &amp; assumptions</summary>
          <div className="disc-body">
            <div>
              <h5>What this means</h5>
              <p>{formula.meaning}</p>
            </div>
            <div>
              <h5>Formula</h5>
              <pre>{formula.formula}</pre>
            </div>
            <div>
              <h5>Assumptions</h5>
              <ul className="improve">
                {formula.assumptions.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
            <div>
              <h5>Ways to improve</h5>
              <ul className="improve">
                {formula.improve.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
          </div>
        </details>
      ) : null}
    </section>
  );
}
