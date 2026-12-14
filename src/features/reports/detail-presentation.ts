import type {
  ReportDetail,
  ReportHistoryItem,
  ConsumerTicketStatus,
  ConsumerServiceMemoUpdate,
} from "./data.ts";
import { formatReportDate } from "./data.ts";
import { parseApiInstant } from "../../utils/manila-time.ts";

export const reportStatusDescription: Record<ConsumerTicketStatus, string> = {
  under_review: "ALECO is checking the issue and service details you submitted.",
  verified: "ALECO has validated the concern for action.",
  rejected: "ALECO could not accept the report.",
  dispatched: "A field crew has been assigned to your concern.",
  in_progress: "Work is underway to address your concern.",
  resolved: "ALECO has marked the concern as addressed.",
  closed: "This report is closed.",
};

export function consumerClosureNote(note: string): { title: string; description: string } {
  const prefix = "Consumer no response: ";
  if (!note.startsWith(prefix)) return { title: "Closure notes", description: note };
  const reason = note.slice(prefix.length).trim();
  if (!reason) return { title: "Consumer no response", description: note };
  const punctuated = /[.!?]$/.test(reason) ? reason : `${reason}.`;
  return {
    title: "Consumer no response",
    description: `ALECO closed this report for the following reason: ${punctuated} If you still need help, contact ALECO or submit a new report with your current contact and location details.`,
  };
}

/** Routine status copy is a description; a substantive published note is an alert. */
export function consumerClosureAlert(note: string | null | undefined) {
  const text = note?.trim();
  if (!text) return null;
  const normalized = text.toLowerCase().replace(/[.!\s]+$/g, "");
  if (normalized === "your report has been closed" || normalized === "this report is closed") return null;
  if (/^consumer no response\s*:\s*$/i.test(text)) return null;
  return consumerClosureNote(text);
}

export function reportDetailScope(input: {
  principalId: string | null;
  sessionId: string | null;
  identityId: string | null;
  reportId: string;
  serviceAccountId?: string;
  accessRevision: number;
  authorizedServiceAccountIds: readonly string[];
}) {
  if (
    !input.principalId ||
    !input.sessionId ||
    !input.identityId ||
    !input.reportId ||
    (input.serviceAccountId &&
      !input.authorizedServiceAccountIds.includes(input.serviceAccountId))
  )
    return null;
  return JSON.stringify([
    input.principalId,
    input.sessionId,
    input.identityId,
    input.accessRevision,
    input.serviceAccountId ?? "all",
    input.reportId,
  ]);
}

export function reportAccessUnavailable(error: unknown) {
  const status =
    error && typeof error === "object" && "status" in error
      ? error.status
      : null;
  return status === 401 || status === 403 || status === 404 || status === 410;
}

export function publishedRestorationEstimate(update: {
  estimateStartAt: string | null;
  estimateEndAt: string | null;
  estimateUnavailableReason: string | null;
}) {
  if (
    parseApiInstant(update.estimateStartAt ?? "") &&
    parseApiInstant(update.estimateEndAt ?? "")
  ) {
    return `${formatReportDate(update.estimateStartAt!)} to ${formatReportDate(update.estimateEndAt!)}`;
  }
  return typeof update.estimateUnavailableReason === "string" &&
    update.estimateUnavailableReason.trim()
    ? update.estimateUnavailableReason
    : "Restoration time has not been confirmed.";
}

export type ReportTimelineRow = {
  followUpCycle?:number;
  followUpStart?:boolean;
  id: string;
  status: ConsumerTicketStatus | null;
  changedAt: string | null;
  note: string | null;
  current: boolean;
};

export function reportTimelineDescription(row: Pick<ReportTimelineRow, "note" | "status" | "current">) {
  if (row.note && row.status !== "rejected") return row.note;
  return row.status ? reportStatusDescription[row.status] : null;
}

export function reportRejectionAlert(row: Pick<ReportTimelineRow, "note" | "status" | "current">, currentRejectionReason?: string | null) {
  if (row.status !== "rejected") return null;
  const reason = (row.current ? currentRejectionReason?.trim() || row.note?.trim() : row.note?.trim()) || "";
  return reason && reason !== "Your report could not be accepted." ? reason : null;
}

export function reportTimelineRows(
  report: Pick<ReportDetail, "status" | "history">,
): ReportTimelineRow[] {
  const rows:ReportTimelineRow[] = report.history.map((item) => ({
    id: item.id,
    followUpCycle:item.followUpCycle,
    followUpStart:item.followUpStart,
    status: item.toStatus,
    changedAt: parseApiInstant(item.changedAt) ? item.changedAt : null,
    note: item.note,
    current: false,
  }));
  const latest = rows[rows.length - 1];
  if (latest && latest.status === report.status) latest.current = true;
  else
    rows.push({
      id: "current-status",
      status: report.status,
      // A current status without history does not supply the time it was reached.
      changedAt: null,
      note: report.status
        ? reportStatusDescription[report.status]
        : "Refresh to retrieve the latest status update.",
      current: true,
    });
  return rows;
}

export function reportRejectionReason(report: {
  history: readonly ReportHistoryItem[];
}) {
  return (
    [...report.history]
      .reverse()
      .find((item) => item.toStatus === "rejected" && item.note?.trim())
      ?.note ?? null
  );
}

// Only place a published update where the complete, ordered history identifies one status interval.
export function memoUpdatesByHistoryId(report: Pick<ReportDetail, "status" | "history" | "consumerUpdates">) {
  const result: Record<string, ConsumerServiceMemoUpdate[]> = {};
  const history = report.history;
  const times = history.map(item => parseApiInstant(item.changedAt)?.getTime());
  if (!history.length || times.some(time => time === undefined) || history.some((item, index) =>
    index > 0 && (times[index]! <= times[index - 1]! || item.fromStatus !== history[index - 1].toStatus))) return result;
  const seen = new Set<string>();
  for (const update of report.consumerUpdates) {
    if (update.appliesToReportAtPublication !== true || seen.has(update.id)) continue;
    seen.add(update.id);
    const at = parseApiInstant(update.publishedAt)?.getTime();
    if (at === undefined || times.includes(at)) continue;
    const index = times.findIndex((start, i) => at > start! && (i + 1 < times.length ? at < times[i + 1]! : report.status === history[i].toStatus));
    if (index < 0) continue;
    (result[history[index].id] ??= []).push(update);
  }
  for (const updates of Object.values(result)) updates.sort((a, b) => parseApiInstant(a.publishedAt)!.getTime() - parseApiInstant(b.publishedAt)!.getTime() || a.id.localeCompare(b.id));
  return result;
}
