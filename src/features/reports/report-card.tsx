import { ActivityCard } from "@/components/activity-card";
import { formatManilaDateTime } from "@/utils/manila-time";
import { consumerTicketStatusLabel, reportCardDate, type Report } from "./data";
import { ReportStatusBadge } from "./report-status-badge";
export function ReportCard({ report, onPress }: { report: Report; onPress: () => void }) {
  const unread = !!report.unreadNotificationIds?.length;
  const date = reportCardDate(report);
  return <ActivityCard reference={report.ticketNumber?.trim() || "Reference pending"}
    title={report.typeTitle?.trim() || report.title} metadata={date.label + ": " + formatManilaDateTime(date.date)}
    footer={report.displayAddress?.trim() || report.categoryTitle?.trim()}
    badge={<ReportStatusBadge status={report.status} />}
    badgeLabel={consumerTicketStatusLabel(report.status)} unread={unread} onPress={onPress} />;
}
