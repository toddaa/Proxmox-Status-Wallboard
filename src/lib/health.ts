export type HealthLevel = "ok" | "warn" | "critical";

// Classifies a "lower is better" metric: under 80% is fine, 80-95% is a
// warning, above 95% is critical.
export function healthLevel(percent: number): HealthLevel {
  if (percent > 95) return "critical";
  if (percent > 80) return "warn";
  return "ok";
}

// Picks a status color for a "lower is better" metric.
// Under 80% returns the provided base color (the metric's normal accent);
// 80-95% returns the warning color; above 95% returns red.
export function healthColor(
  percent: number,
  baseColor: string = "var(--status-running)"
): string {
  const level = healthLevel(percent);
  if (level === "critical") return "var(--status-error)";
  if (level === "warn") return "var(--status-warn)";
  return baseColor;
}

// Short word for a health level, so state is never carried by color alone.
export function healthWord(level: HealthLevel): string {
  if (level === "critical") return "Critical";
  if (level === "warn") return "High";
  return "Healthy";
}
