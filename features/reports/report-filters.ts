export type ReportDatePreset =
  | "today"
  | "yesterday"
  | "last7days"
  | "last30days"
  | "thisMonth"
  | "all"
  | "custom";

export interface ReportDateRangeFilter {
  preset: ReportDatePreset;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
}

export interface ResolvedDateBounds {
  startMs: number | null;
  endMs: number | null;
  label: string;
}

export const REPORT_DATE_PRESETS: { id: ReportDatePreset; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "last7days", label: "Last 7 Days" },
  { id: "last30days", label: "Last 30 Days" },
  { id: "thisMonth", label: "This Month" },
  { id: "all", label: "All Time" },
  { id: "custom", label: "Custom Range" },
];

export function formatLocalDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getLocalDateKey(date: Date): string {
  return formatLocalDateInputValue(date);
}

export function getLocalMonthKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function parseDateInputStart(dateStr: string): number | null {
  if (!dateStr) return null;
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return null;
  }
  const [y, m, d] = parts;
  return new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
}

function parseDateInputEnd(dateStr: string): number | null {
  if (!dateStr) return null;
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return null;
  }
  const [y, m, d] = parts;
  return new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
}

export function resolveDateRangeBounds(
  range: ReportDateRangeFilter,
  now: Date = new Date()
): ResolvedDateBounds {
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();

  const todayStart = new Date(y, m, d, 0, 0, 0, 0).getTime();
  const todayEnd = new Date(y, m, d, 23, 59, 59, 999).getTime();
  const dayMs = 24 * 60 * 60 * 1000;

  switch (range.preset) {
    case "today":
      return { startMs: todayStart, endMs: todayEnd, label: "Today" };
    case "yesterday":
      return {
        startMs: todayStart - dayMs,
        endMs: todayStart - 1,
        label: "Yesterday",
      };
    case "last7days":
      return {
        startMs: todayStart - 6 * dayMs,
        endMs: todayEnd,
        label: "Last 7 Days",
      };
    case "last30days":
      return {
        startMs: todayStart - 29 * dayMs,
        endMs: todayEnd,
        label: "Last 30 Days",
      };
    case "thisMonth":
      return {
        startMs: new Date(y, m, 1, 0, 0, 0, 0).getTime(),
        endMs: todayEnd,
        label: "This Month",
      };
    case "custom": {
      const startMs = parseDateInputStart(range.startDate);
      const endMs = parseDateInputEnd(range.endDate);
      if (startMs !== null && endMs !== null) {
        return {
          startMs: Math.min(startMs, endMs),
          endMs: Math.max(startMs, endMs),
          label: `${range.startDate} to ${range.endDate}`,
        };
      }
      if (startMs !== null) {
        return { startMs, endMs: null, label: `From ${range.startDate}` };
      }
      if (endMs !== null) {
        return { startMs: null, endMs, label: `Until ${range.endDate}` };
      }
      return { startMs: null, endMs: null, label: "Custom Range" };
    }
    case "all":
    default:
      return { startMs: null, endMs: null, label: "All Time" };
  }
}

export function isTimestampWithinBounds(
  isoOrDate: string | undefined,
  bounds: ResolvedDateBounds
): boolean {
  if (bounds.startMs === null && bounds.endMs === null) return true;
  if (!isoOrDate) return false;
  const ts = new Date(isoOrDate).getTime();
  if (Number.isNaN(ts)) return false;
  if (bounds.startMs !== null && ts < bounds.startMs) return false;
  if (bounds.endMs !== null && ts > bounds.endMs) return false;
  return true;
}

export function formatShortDateLabel(dateKey: string): string {
  const parts = dateKey.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return dateKey;
  }
  const [y, m, d] = parts;
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatCompactChartDate(dateKey: string): string {
  const parts = dateKey.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return dateKey;
  }
  const [y, m, d] = parts;
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
}

export function formatMonthLabel(monthKey: string): string {
  const parts = monthKey.split("-").map(Number);
  if (parts.length !== 2 || parts.some((n) => !Number.isFinite(n))) {
    return monthKey;
  }
  const [y, m] = parts;
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
  });
}
