// Hex equivalents of the Tailwind accents already used across the app's
// gradients/badges (see BookCard, BookDetailsCard, Reader) - kept in one
// place so every chart shares the same palette instead of picking its
// own colors.
export const CHART_COLORS = {
  indigo: "#4f46e5",
  violet: "#7c3aed",
  cyan: "#0891b2",
  emerald: "#10b981",
  amber: "#f59e0b",
  rose: "#f43f5e",
  slate: "#94a3b8",
};

export const CHART_PALETTE = [
  CHART_COLORS.indigo,
  CHART_COLORS.emerald,
  CHART_COLORS.amber,
  CHART_COLORS.violet,
  CHART_COLORS.rose,
  CHART_COLORS.cyan,
];

export function formatShortDate(isoDate) {
  const d = new Date(`${isoDate}T00:00:00`);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
