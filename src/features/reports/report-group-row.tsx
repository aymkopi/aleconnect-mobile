import { Pressable, View, useWindowDimensions } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { Badge } from "@/components/panelui/badge";
import { Text } from "@/components/panelui/text";
import { useAppColors } from "@/hooks/use-app-colors";
import type { Report } from "./data";
import {
  formatCompactReportDate,
  reportAxisDate,
  type ReportSortAxis,
} from "./main-filter";
import { ReportStatusBadge } from "./report-status-badge";
import { consumerTicketStatusLabel } from "./status";

export function ReportGroupRow({
  report,
  sort = "updated",
  onPress,
}: {
  report: Report;
  sort?: ReportSortAxis;
  onPress: () => void;
}) {
  const [primary] = useAppColors(["primary"]);
  const { fontScale } = useWindowDimensions();
  const unread = !!report.unreadNotificationIds?.length;
  const reference = report.ticketNumber?.trim() || "Reference pending";
  const title = report.typeTitle?.trim() || report.title;
  const axis = reportAxisDate(report, sort);
  const compactDate = formatCompactReportDate(axis.date);
  const dateLabel = compactDate ? `${axis.verb} ${compactDate}` : "";
  const metaLine = [reference, dateLabel].filter(Boolean).join(" · ");
  const location =
    report.displayAddress?.trim() || report.categoryTitle?.trim() || "";
  const statusLabel = consumerTicketStatusLabel(report.status);
  const lines = fontScale > 1.15 ? undefined : 1;
  const a11yLabel = [
    reference,
    statusLabel,
    title,
    dateLabel,
    location,
    unread ? "Unread report update" : undefined,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      onPress={onPress}
      className={
        unread
          ? "bg-notification-unread px-4 py-3 gap-1"
          : "px-4 py-3 gap-1"
      }
      style={{ minHeight: 68 }}
    >
      <View className="flex-row items-center gap-2">
        {unread ? (
          <View
            accessibilityElementsHidden
            importantForAccessibility="no"
            className="h-2 w-2 rounded-full bg-primary shrink-0"
          />
        ) : null}
        <Text
          size="base"
          weight="semibold"
          numberOfLines={lines}
          ellipsizeMode="tail"
          className="flex-1 min-w-0 leading-snug"
        >
          {title}
        </Text>
        <View className="flex-row items-center gap-1.5 shrink-0">
          <ReportStatusBadge status={report.status} />
          {unread ? (
            <Badge
              variant="info"
              accessibilityElementsHidden
              importantForAccessibility="no"
              className="rounded-full px-2.5 py-0.5"
              labelClassName="text-xs font-medium leading-4"
            >
              New
            </Badge>
          ) : null}
        </View>
      </View>

      <Text
        size="xs"
        muted
        numberOfLines={lines}
        className="leading-4 tabular-nums"
      >
        {metaLine}
      </Text>

      <View className="flex-row items-center gap-2">
        <Text
          size="xs"
          muted
          numberOfLines={lines}
          ellipsizeMode="tail"
          className="flex-1 min-w-0 leading-4"
        >
          {location || "Location not specified"}
        </Text>
        <ChevronRight size={16} color={primary} style={{ flexShrink: 0 }} />
      </View>
    </Pressable>
  );
}
