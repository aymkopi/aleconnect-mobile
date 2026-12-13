import { View } from "react-native";
import { useUniwind } from "uniwind";
import { consumerTicketStatusColors } from "./status";
import { Text } from "@/components/panelui/text";
import { Alert } from "@/components/panelui/alert";
import {
  consumerMessageTimelineIndex,
  consumerTicketStatusLabel,
  formatReportDate,
  type ReportDetail,
} from "./data";
import {
  consumerClosureNote,
  reportStatusDescription,
  reportTimelineRows,
} from "./detail-presentation";

export function ReportTimeline({ report }: { report: ReportDetail }) {
  const { theme } = useUniwind();
  const dark = theme === "dark" || theme.endsWith("-dark");
  const rows = reportTimelineRows(report);
  const messageIndex = consumerMessageTimelineIndex(
    rows.map((row) => ({
      toStatus: row.status,
      changedAt: row.changedAt ?? "",
    })),
    report.consumerMessage,
  );
  return (
    <View className="rounded-xl bg-card p-3">
      {rows.map((row, index) => (
        <View key={`${row.id}:${index}`} className="flex-row gap-3">
          <View className="items-center w-4">
            <View
              className="h-2.5 w-2.5 rounded-full mt-1.5"
              style={{ backgroundColor: consumerTicketStatusColors(row.status, dark).foreground }}
            />
            {index < rows.length - 1 ? (
              <View
                className="w-px flex-1 bg-border mt-1 mb-1"
                style={{ minHeight: 24 }}
              />
            ) : null}
          </View>
          <View
            className="flex-1 gap-0.5"
            style={{ paddingBottom: index < rows.length - 1 ? 16 : 0 }}
          >
            {!report.closurePolicy&&rows.some(item=>(item.followUpCycle??0)>0)&&(index===0||row.followUpStart)?<Text size="xs" weight="semibold" className="text-primary mb-2">{row.followUpCycle?`Follow-up ${row.followUpCycle}`:"Initial report"}</Text>:null}
            <Text size="sm" weight={row.current ? "semibold" : "normal"}>
              {consumerTicketStatusLabel(row.status)}
            </Text>
            {row.changedAt ? (
              <Text size="xs" muted>
                {formatReportDate(row.changedAt)}
              </Text>
            ) : null}
            {row.note && row.status === "closed" ? (
              <Alert variant="info" className="mt-3">
                <Alert.Indicator iconProps={{ size: 14 }} />
                <Alert.Content>
                  <Alert.Title className="text-xs font-semibold">
                    {consumerClosureNote(row.note).title}
                  </Alert.Title>
                  <Alert.Description className="text-xs">
                    {consumerClosureNote(row.note).description}
                  </Alert.Description>
                </Alert.Content>
              </Alert>
            ) : row.note ? (
              <Text size="xs" muted>
                {row.note}
              </Text>
            ) : row.current && row.status ? (
              <Text size="xs" muted>
                {reportStatusDescription[row.status]}
              </Text>
            ) : null}
            {!row.changedAt && row.current ? (
              <Text size="xs" muted>
                Status change time is not available.
              </Text>
            ) : null}
            {index === messageIndex && report.consumerMessage ? (
              <Alert variant="warning" className="mt-3">
                <Alert.Indicator iconProps={{ size: 14 }} />
                <Alert.Content>
                  <Alert.Title className="text-xs font-semibold">Linked to an active incident</Alert.Title>
                  <Alert.Description className="text-xs">{report.consumerMessage}</Alert.Description>
                </Alert.Content>
              </Alert>
            ) : null}
          </View>
        </View>
      ))}
      {!report.history.length ? (
        <Text size="xs" muted className="mt-3">
          Earlier status history is not available.
        </Text>
      ) : null}
    </View>
  );
}
