import {
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useReveal } from "../hooks/useReveal";

/* ---- Reveal wrapper ---------------------------------------------------- */
export function Reveal({
  children,
  className = "",
  as: As = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "article";
}) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <As ref={ref as never} className={`reveal ${className}`}>
      {children}
    </As>
  );
}

/* ---- Status badge ------------------------------------------------------ */
export type BadgeKind =
  | "estimated"
  | "synthetic"
  | "calibrated"
  | "danger"
  | "default";

export function StatusBadge({
  kind = "default",
  children,
}: {
  kind?: BadgeKind;
  children: ReactNode;
}) {
  return <span className={`status-badge ${kind}`}>{children}</span>;
}

/* ---- Segmented control ------------------------------------------------- */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  ariaLabel?: string;
}) {
  return (
    <div className="seg" role="radiogroup" aria-label={ariaLabel}>
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={o.value === value}
          className={o.value === value ? "on" : ""}
          onClick={() => onChange(o.value)}
          type="button"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---- Toggle ------------------------------------------------------------ */
export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      className={`toggle ${checked ? "on" : ""}`}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
    >
      <span className="switch" aria-hidden />
      <span style={{ fontSize: 12.5 }}>{label}</span>
    </button>
  );
}

/* ---- Collapsible control group ---------------------------------------- */
export function ControlGroup({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details className="control-group" open={defaultOpen}>
      <summary>
        <span>{title}</span>
        <span className="chev" aria-hidden>
          ▶
        </span>
      </summary>
      <div className="group-body">{children}</div>
    </details>
  );
}

/* ---- Numeric slider + input ------------------------------------------- */
interface NumericFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  /** logarithmic slider mapping for wide domains */
  log?: boolean;
  /** integer-only input */
  integer?: boolean;
  format?: (v: number) => string;
  onChange: (v: number) => void;
}

function toSlider(v: number, min: number, max: number, log: boolean): number {
  if (!log) return v;
  const lmin = Math.log10(Math.max(1, min));
  const lmax = Math.log10(Math.max(min + 1, max));
  const lv = Math.log10(Math.max(1, v));
  return ((lv - lmin) / (lmax - lmin)) * 1000;
}

function fromSlider(s: number, min: number, max: number, log: boolean): number {
  if (!log) return s;
  const lmin = Math.log10(Math.max(1, min));
  const lmax = Math.log10(Math.max(min + 1, max));
  return 10 ** (lmin + (s / 1000) * (lmax - lmin));
}

export function NumericField({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  log = false,
  integer = false,
  format,
  onChange,
}: NumericFieldProps) {
  const [draft, setDraft] = useState<string>(String(value));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(String(value));
    setError(null);
  }, [value]);

  const commit = (raw: string) => {
    if (raw.trim() === "") {
      setError("Required");
      return;
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      setError("Not a number");
      return;
    }
    const clamped = Math.min(Math.max(parsed, min), max);
    const final = integer ? Math.round(clamped) : clamped;
    setError(null);
    onChange(final);
    setDraft(String(final));
  };

  const fill = log
    ? toSlider(value, min, max, true) / 10
    : ((value - min) / (max - min)) * 100;

  return (
    <div className="field">
      <div className="field-top">
        <label>{label}</label>
        <span className="val">
          {format ? format(value) : value.toLocaleString()}
          {unit ? <span className="unit"> {unit}</span> : null}
        </span>
      </div>
      <input
        type="range"
        min={log ? 0 : min}
        max={log ? 1000 : max}
        step={log ? 1 : step}
        value={log ? toSlider(value, min, max, true) : value}
        style={{ ["--fill" as string]: `${Math.max(0, Math.min(100, fill))}%` }}
        aria-label={`${label}${unit ? ` in ${unit}` : ""}`}
        onChange={(e) => {
          const raw = Number(e.target.value);
          const next = log ? fromSlider(raw, min, max, true) : raw;
          const snapped = integer || log ? Math.round(next) : next;
          onChange(Math.min(Math.max(snapped, min), max));
        }}
      />
      <div className="num-row">
        <input
          className={`text-input ${error ? "invalid" : ""}`}
          inputMode="decimal"
          value={draft}
          aria-label={`${label} exact value`}
          aria-invalid={error ? true : undefined}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit((e.target as HTMLInputElement).value);
          }}
        />
        {unit ? <span className="unit">{unit}</span> : null}
      </div>
      {error ? <span className="err">{error}</span> : null}
    </div>
  );
}
