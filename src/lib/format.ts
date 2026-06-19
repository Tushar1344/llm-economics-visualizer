// Display formatting helpers. UI-only; no economics here.

export function formatMoney(value: number): string {
  if (!Number.isFinite(value)) return "—";
  if (value === 0) return "$0";
  if (Math.abs(value) < 0.01) return `$${value.toFixed(4)}`;
  if (Math.abs(value) < 1) return `$${value.toFixed(3)}`;
  return `$${value.toFixed(2)}`;
}

export function formatMs(value: number): string {
  if (!Number.isFinite(value)) return "—";
  if (value >= 60_000) return `${(value / 60_000).toFixed(1)} min`;
  if (value >= 1000) return `${(value / 1000).toFixed(2)} s`;
  return `${value.toFixed(0)} ms`;
}

export function formatTokens(value: number): string {
  if (!Number.isFinite(value)) return "—";
  if (value >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (value >= 1000) return `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k`;
  return `${Math.round(value)}`;
}

export function formatGB(value: number): string {
  if (!Number.isFinite(value)) return "—";
  if (Math.abs(value) >= 1000) return `${(value / 1000).toFixed(2)} TB`;
  return `${value.toFixed(value < 10 ? 2 : 1)} GB`;
}

export function formatNumber(value: number, digits = 0): string {
  if (!Number.isFinite(value)) return "—";
  return value.toLocaleString(undefined, {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  });
}

export function formatPct(value01: number, digits = 0): string {
  if (!Number.isFinite(value01)) return "—";
  return `${(value01 * 100).toFixed(digits)}%`;
}

export function formatRps(value: number): string {
  if (!Number.isFinite(value)) return "—";
  if (value < 1) return `${value.toFixed(2)} rps`;
  return `${value.toFixed(1)} rps`;
}

export interface Delta {
  pct: number;
  direction: "up" | "down" | "flat";
}

/** Signed percentage delta vs a baseline value. */
export function computeDelta(current: number, baseline: number): Delta | null {
  if (!Number.isFinite(baseline) || Math.abs(baseline) < 1e-12) return null;
  const pct = ((current - baseline) / Math.abs(baseline)) * 100;
  const direction =
    Math.abs(pct) < 0.5 ? "flat" : pct > 0 ? "up" : "down";
  return { pct, direction };
}

export function formatDelta(d: Delta): string {
  if (d.direction === "flat") return "no change";
  const arrow = d.direction === "up" ? "▲" : "▼";
  return `${arrow} ${Math.abs(d.pct).toFixed(0)}%`;
}

export function compactContext(tokens: number): string {
  return formatTokens(tokens);
}
