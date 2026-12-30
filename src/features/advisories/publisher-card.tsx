import type { GestureResponderEvent } from "react-native";
import { ActivityCard } from "@/components/activity-card";
import { Badge } from "@/components/panelui/badge";
import type { MobilePublicUpdate } from "@/services/public-updates";
import { formatManilaAdvisoryInterruptionRange, formatManilaDateTime, parseApiInstant } from "@/utils/manila-time";
import { advisoryCardTitle, advisorySchedule, updateTopicLabel } from "./presentation";
export function PublisherCard({ item, onPress, onPressIn, height, onContentHeight }: {
  item: MobilePublicUpdate; onPress: (event: GestureResponderEvent) => void; onPressIn?: (event: GestureResponderEvent) => void; height?: number; onContentHeight?: (height: number) => void;
}) {
  if (item.kind === "advisory") {
    const schedule = advisorySchedule(item);
    const metadata = schedule?.label === "Restored at"
      ? "Restored at " + formatManilaDateTime(schedule.start!)
      : schedule
        ? formatManilaAdvisoryInterruptionRange(schedule.start, schedule.end) ?? "Schedule not announced"
        : "Published: " + formatManilaDateTime(item.publishedAt);
    const important = ["high", "critical"].includes(item.severity);
    return <ActivityCard reference={item.controlNumber?.trim() || "ALECO advisory"}
      title={advisoryCardTitle(item)} metadata={metadata} height={height} onContentHeight={onContentHeight} onPressIn={onPressIn} onPress={onPress}
      footer={item.audience?.trim()} badgeLabel={important ? "Important" : undefined}
      badge={important ? <Badge variant="destructive" className="rounded-full px-2.5 py-0.5" labelClassName="text-xs font-medium leading-4">Important</Badge> : undefined} />;
  }
  const firstLine = item.message.trim().split(/\r?\n/, 1)[0];
  const title = firstLine.split(/[.!?](?=\s)/, 1)[0].trim() || "ALECO update";
  const topic = item.topic?.trim() ? updateTopicLabel(item.topic.trim()) : undefined;
  return <ActivityCard reference={item.pageName?.trim() || "ALECO"} title={title}
    metadata={parseApiInstant(item.publishedAt) ? "Published: " + formatManilaDateTime(item.publishedAt) : "Facebook post"} height={height} onContentHeight={onContentHeight} onPressIn={onPressIn} onPress={onPress}
    badgeLabel={topic} badge={topic ? <Badge variant="info" className="rounded-full px-2.5 py-0.5" labelClassName="text-xs font-medium leading-4">{topic}</Badge> : undefined} />;
}
