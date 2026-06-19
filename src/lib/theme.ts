// Chart palette mapped to the design-system semantic roles (doc 06).
// Color-blind-safe leaning; categories never rely on red/green alone.

export const COLORS = {
  ink: "#11212b",
  muted: "#566571",
  muted2: "#8496a3",
  line: "#d9e2ec",
  grid: "#e5ecf4",

  current: "#2f6fb0", // current scenario (blue)
  baseline: "#7a8896", // baseline (gray)
  improve: "#2f8f5b", // savings (green)
  caution: "#b68a2e", // amber
  invalid: "#b42318", // OOM / unstable (red)

  teal: "#15a39c",
  tealDeep: "#0d7c77",
  sage: "#4e8c84",
  plum: "#7e5a6b",
  indigo: "#5b6dc7",
  rust: "#b5642f",
};

// Multi-series ordered palette (distinct hues, distinguishable in grayscale by
// pairing with dasharrays in chart code).
export const SERIES = [
  COLORS.current,
  COLORS.teal,
  COLORS.plum,
  COLORS.caution,
  COLORS.sage,
  COLORS.indigo,
  COLORS.rust,
];

export const chartMargin = { top: 8, right: 16, bottom: 4, left: 4 };
