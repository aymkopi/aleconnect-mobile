import { defaultBrowseFilters, filterBrowseReports } from "./browse-filter.ts";
import { reportCardDate, type Report } from "./data.ts";
import { consumerTicketStatusLabel } from "./status.ts";
import { parseApiInstant } from "../../utils/manila-time.ts";

export type ReportSortAxis = "newest" | "oldest" | "updated" | "status";
export type ReportTab = "all" | "open" | "resolved";
export type ReportRecencySection = {
  key: string;
  title: string;
  items: Report[];
};

const openStatuses = new Set([
  "under_review",
  "verified",
  "dispatched",
  "in_progress",
]);
export function filterReportTab(rows: readonly Report[], tab: ReportTab) {
  return rows.filter(
    (row) =>
      tab === "all" ||
      (tab === "open"
        ? openStatuses.has(row.status ?? "")
        : row.status === "resolved"),
  );
}
export function getReportTabCounts(rows: readonly Report[]) {
  return {
    all: rows.length,
    open: filterReportTab(rows, "open").length,
    resolved: filterReportTab(rows, "resolved").length,
  };
}
export function filterReportPeriod(
  rows: readonly Report[],
  period: string,
  now = new Date(),
  start = "",
  end = "",
) {
  return filterBrowseReports(
    rows,
    { ...defaultBrowseFilters, period, start, end },
    now,
  );
}

/**
 * Single authoritative date + verb for sorting, section grouping, and row
 * metadata so a report's displayed date always matches its section header.
 */
export function reportAxisDate(
  report: Pick<Report, "status" | "statusChangedAt" | "updatedAt" | "createdAt">,
  sort: ReportSortAxis = "updated",
): { verb: "Updated" | "Submitted"; date: string } {
  if (sort === "newest" || sort === "oldest") {
    return { verb: "Submitted", date: report.createdAt };
  }
  const latest = reportCardDate(report);
  const createdMs = parseApiInstant(report.createdAt)?.getTime() ?? 0;
  const latestMs = parseApiInstant(latest.date)?.getTime() ?? 0;
  const wasUpdated =
    latest.label === "Latest update" && latestMs > createdMs + 60_000;
  return {
    verb: wasUpdated ? "Updated" : "Submitted",
    date: wasUpdated ? latest.date : report.createdAt,
  };
}

export function formatCompactReportDate(value: string, now = Date.now()): string {
  const parsed = parseApiInstant(value);
  if (!parsed) return "";
  const ms = parsed.getTime();
  const diffMin = Math.floor((now - ms) / 60000);
  if (diffMin >= -1 && diffMin < 2) return "Just now";
  if (diffMin >= 2 && diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours >= 1 && diffHours < 24) return `${diffHours}h ago`;
  if (diffHours >= 24 && diffHours < 48) return "Yesterday";
  const sameYear =
    new Date(ms).getFullYear() === new Date(now).getFullYear();
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Manila",
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  }).format(parsed);
}

export function groupReportsByRecency(
  rows: readonly Report[],
  sort: ReportSortAxis = "updated",
  now = Date.now(),
): ReportRecencySection[] {
  if (sort === "status") {
    return groupReportsByStatus(rows);
  }
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const thisWeek: Report[] = [];
  const earlier: Report[] = [];
  for (const row of rows) {
    const { date } = reportAxisDate(row, sort);
    const parsed = parseApiInstant(date);
    if (parsed && now - parsed.getTime() <= weekMs) {
      thisWeek.push(row);
    } else {
      earlier.push(row);
    }
  }
  const sections: ReportRecencySection[] = [];
  if (thisWeek.length) {
    sections.push({ key: "this_week", title: "This week", items: thisWeek });
  }
  if (earlier.length) {
    sections.push({ key: "earlier", title: "Earlier", items: earlier });
  }
  return sections;
}

export type ReportMonthSection = {
  key: string;
  title: string;
  items: Report[];
};

const monthYearFormatter = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  month: "long",
  year: "numeric",
});

function manilaMonthKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  const year = parts.find((p) => p.type === "year")?.value ?? "";
  const month = parts.find((p) => p.type === "month")?.value ?? "";
  return `${year}-${month}`;
}

export function groupReportsByStatus(
  rows: readonly Report[],
): ReportMonthSection[] {
  const sections: ReportMonthSection[] = [];
  const byKey = new Map<string, ReportMonthSection>();
  for (const row of rows) {
    const key = row.status ?? "pending";
    const title = consumerTicketStatusLabel(row.status);
    let section = byKey.get(key);
    if (!section) {
      section = { key: `status:${key}`, title, items: [] };
      byKey.set(key, section);
      sections.push(section);
    }
    section.items.push(row);
  }
  return sections;
}

export function groupReportsByMonth(
  rows: readonly Report[],
  sort: ReportSortAxis = "updated",
): ReportMonthSection[] {
  if (sort === "status") {
    return groupReportsByStatus(rows);
  }
  const sections: ReportMonthSection[] = [];
  const byKey = new Map<string, ReportMonthSection>();
  for (const row of rows) {
    const { date } = reportAxisDate(row, sort);
    const parsed = parseApiInstant(date);
    const key = parsed ? manilaMonthKey(parsed) : "unknown";
    const title = parsed ? monthYearFormatter.format(parsed) : "Date unavailable";
    let section = byKey.get(key);
    if (!section) {
      section = { key, title, items: [] };
      byKey.set(key, section);
      sections.push(section);
    }
    section.items.push(row);
  }
  return sections;
}
