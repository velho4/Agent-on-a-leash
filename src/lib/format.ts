export const ACCENT_RAMP: Record<string, { from: string; to: string; ink: string }> = {
  moss: { from: "#dfe6cf", to: "#8ba476", ink: "#2f4024" },
  clay: { from: "#f5dccd", to: "#d18a63", ink: "#6b2f16" },
  ochre: { from: "#f7e5bd", to: "#d9ab54", ink: "#5f4413" },
  indigo: { from: "#dfe1f6", to: "#8f97d6", ink: "#2b3168" },
  plum: { from: "#efdbea", to: "#b985ae", ink: "#512648" },
  teal: { from: "#d6ebe6", to: "#7fb9ad", ink: "#1f4a42" },
  olive: { from: "#e8e9cc", to: "#b2b576", ink: "#454a1c" },
  rose: { from: "#f7dcdf", to: "#d795a0", ink: "#66232c" },
};

export function accentRamp(accent: string | null | undefined) {
  return ACCENT_RAMP[accent ?? "moss"] ?? ACCENT_RAMP.moss;
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function formatRelative(iso: string) {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Math.max(0, Date.now() - then);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}w`;
  return new Date(then).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatExact(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatStat(value: number) {
  if (value < 1000) return String(value);
  return `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`;
}

export function compactNumber(value: number) {
  return value.toLocaleString("en-US");
}
