import { Pressable, View } from "react-native";
import { Info } from "lucide-react-native";
import { Alert } from "@/components/panelui/alert";
import { Button } from "@/components/panelui/button";
import { useAppColors } from "@/hooks/use-app-colors";
import { useLocale } from "@/i18n/locale-context";
import { useUniwind } from "uniwind";
import { consumerTicketStatusColors } from "./status";
import { Text } from "@/components/panelui/text";
import {
  consumerTicketStatusLabel,
  formatReportDate,
  type ReportDetail,
  type ConsumerServiceMemoUpdate,
} from "./data";
import {
  consumerClosureAlert,
  memoUpdatesByHistoryId,
  reportRejectionAlert,
  reportTimelineDescription,
  reportTimelineRows,
} from "./detail-presentation";

export function ReportTimeline({ report, onStatusInfo, onUpdate }: { report: ReportDetail; onStatusInfo: () => void; onUpdate: (update: ConsumerServiceMemoUpdate) => void }) {
  const { t } = useLocale();
  const [primary] = useAppColors(["primary"]);
  const { theme } = useUniwind();
  const dark = theme === "dark" || theme.endsWith("-dark");
  const rows = reportTimelineRows(report);
  const updates = memoUpdatesByHistoryId(report);
  return (
    <View className="rounded-lg bg-card p-3 gap-2">
      <View className="flex-row items-center justify-between gap-2">
        <Text size="sm" weight="semibold" accessibilityRole="header">
          {t("report.progressTimeline")}
        </Text>
        <Button variant="ghost" size="icon" accessibilityLabel="What the statuses mean" onPress={onStatusInfo}><Info size={20} color={primary} /></Button>
      </View>
      <View>
      {rows.map((row, index) => {
        const closureAlert = row.status === "closed" ? consumerClosureAlert(row.note) : null;
        const rejectionReason = reportRejectionAlert(row, report.currentRejectionReason);
        return (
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
            {closureAlert ? (
              <Alert variant="info" className="mt-3">
                <Alert.Indicator iconProps={{ size: 14 }} />
                <Alert.Content>
                  <Alert.Title className="text-xs font-semibold">
                    {closureAlert.title}
                  </Alert.Title>
                  <Alert.Description className="text-xs">
                    {closureAlert.description}
                  </Alert.Description>
                </Alert.Content>
              </Alert>
            ) : reportTimelineDescription(row) ? (
              <Text size="xs" muted>{reportTimelineDescription(row)}</Text>
            ) : null}
            {!row.changedAt && row.current ? (
              <Text size="xs" muted>
                Status change time is not available.
              </Text>
            ) : null}
            {row.current && row.status && report.linkedToActiveIncident === true ? <TimelineAlert title="Linked to an active incident" body={report.consumerMessage ?? "Your report is linked to an incident ALECO is addressing."} /> : null}
            {rejectionReason ? <TimelineAlert title="Reason from ALECO" body={rejectionReason} /> : null}
            {(updates[row.id] ?? []).map(update => <TimelineAlert key={update.id} title="Service Memo update" body={update.body} timestamp={formatReportDate(update.publishedAt)} onPress={() => onUpdate(update)} />)}
          </View>
        </View>
      ); })}
      {!report.history.length ? (
        <Text size="xs" muted className="mt-3">
          Earlier status history is not available.
        </Text>
      ) : null}
      </View>
    </View>
  );
}

function TimelineAlert({ title, body, timestamp, onPress }: { title: string; body: string; timestamp?: string; onPress?: () => void }) {
  const content = <Alert variant="warning" className="mt-3"><Alert.Indicator iconProps={{ size: 14 }} /><Alert.Content>
    <Alert.Title className="text-xs font-semibold">{title}</Alert.Title><Alert.Description className="text-xs">{body}</Alert.Description>
    {timestamp ? <Text size="xs" muted>{timestamp}</Text> : null}
  </Alert.Content></Alert>;
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={`${title}: ${body}`} onPress={onPress}>{content}</Pressable> : content;
}
