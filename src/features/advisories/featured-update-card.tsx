import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Megaphone,
  Sparkles,
  Zap,
} from "lucide-react-native";
import { useUniwind } from "uniwind";
import { Badge } from "@/components/panelui/badge";
import { Text } from "@/components/panelui/text";
import { useAppColors } from "@/hooks/use-app-colors";
import type { MobilePublicUpdate } from "@/services/public-updates";
import {
  formatManilaAdvisoryInterruptionRange,
  formatManilaDateTime,
  parseApiInstant,
} from "@/utils/manila-time";
import {
  advisoryCardTitle,
  advisorySchedule,
  updateTopicLabel,
  type HighlightReason,
} from "./presentation";

const REASON_META: Record<
  HighlightReason,
  { label: string; Icon: typeof Sparkles }
> = {
  near_you: { label: "Near your area", Icon: MapPin },
  urgent: { label: "High priority", Icon: AlertTriangle },
  active_outage: { label: "Active interruption", Icon: Zap },
  latest: { label: "Most relevant", Icon: Sparkles },
};

export function FeaturedUpdateCard({
  item,
  reason,
  onPress,
}: {
  item: MobilePublicUpdate;
  reason: HighlightReason;
  onPress: () => void;
}) {
  const { theme } = useUniwind();
  const isDark = theme === "dark" || theme.endsWith("-dark");
  const [primary, primaryForeground] = useAppColors([
    "primary",
    "primary-foreground",
  ]);
  const reasonMeta = REASON_META[reason];
  const isAdvisory = item.kind === "advisory";

  const important =
    isAdvisory && ["high", "critical"].includes(item.severity);
  const restored = isAdvisory && item.type === "restoration";
  const topic = item.topic?.trim() ? updateTopicLabel(item.topic.trim()) : undefined;

  const ReasonIcon =
    !isAdvisory && reason === "latest"
      ? Megaphone
      : restored && reason === "latest"
        ? CheckCircle2
        : reasonMeta.Icon;

  const reference = isAdvisory
    ? item.controlNumber?.trim() || "ALECO advisory"
    : item.pageName?.trim() || "ALECO";

  const title = isAdvisory
    ? advisoryCardTitle(item)
    : item.message.trim().split(/\r?\n/, 1)[0]?.split(/[.!?](?=\s)/, 1)[0]?.trim() ||
      "ALECO update";

  const schedule = isAdvisory ? advisorySchedule(item) : null;
  const summary = isAdvisory
    ? schedule?.label === "Restored at"
      ? "Restored at " + formatManilaDateTime(schedule.start!)
      : schedule
        ? formatManilaAdvisoryInterruptionRange(schedule.start, schedule.end) ??
          "Schedule not announced"
        : item.content.trim() ||
          "Published: " + formatManilaDateTime(item.publishedAt)
    : item.message.trim() ||
      (parseApiInstant(item.publishedAt)
        ? "Published: " + formatManilaDateTime(item.publishedAt)
        : "Facebook post");

  const metaLine = isAdvisory
    ? item.audience?.trim() ||
      "Published: " + formatManilaDateTime(item.publishedAt)
    : parseApiInstant(item.publishedAt)
      ? "Published: " + formatManilaDateTime(item.publishedAt)
      : "Facebook post";

  const badgeLabel = important
    ? "Important"
    : restored
      ? "Restored"
      : topic;

  const ink = primaryForeground;
  const mutedInk = isDark
    ? "rgba(0, 6, 15, 0.78)"
    : "rgba(255, 255, 255, 0.88)";
  const chipBg = isDark
    ? "rgba(0, 6, 15, 0.12)"
    : "rgba(255, 255, 255, 0.18)";
  const badgeBg = important
    ? isDark
      ? "#B91C1C"
      : "#FFFFFF"
    : restored
      ? isDark
        ? "#065F46"
        : "#FFFFFF"
      : chipBg;
  const badgeInk = important
    ? isDark
      ? "#FFFFFF"
      : "#AD2835"
    : restored
      ? isDark
        ? "#FFFFFF"
        : "#047857"
      : ink;

  const a11yLabel = [
    reasonMeta.label,
    badgeLabel,
    reference,
    title,
    summary,
    metaLine,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      onPress={onPress}
      className="overflow-hidden rounded-lg p-5 justify-between gap-4"
      style={{ backgroundColor: primary, minHeight: 196 }}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <Defs>
            <RadialGradient
              id="featured-update-glow"
              cx="88%"
              cy="95%"
              r="65%"
              fx="88%"
              fy="95%"
            >
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={isDark ? 0.28 : 0.22} />
              <Stop offset="0.6" stopColor="#FFFFFF" stopOpacity={isDark ? 0.08 : 0.06} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#featured-update-glow)" />
        </Svg>
      </View>
      <View className="flex-row items-center justify-between gap-2">
        <View
          className="flex-row items-center gap-1.5 rounded-full px-2.5 py-1"
          style={{ backgroundColor: chipBg }}
        >
          <ReasonIcon size={14} color={ink} />
          <Text size="xs" weight="semibold" className="leading-4" style={{ color: ink }}>
            {reasonMeta.label}
          </Text>
        </View>
        {badgeLabel ? (
          <Badge
            variant="secondary"
            className="rounded-full px-2.5 py-0.5"
            style={{ backgroundColor: badgeBg }}
          >
            <Text size="xs" weight="semibold" className="leading-4" style={{ color: badgeInk }}>
              {badgeLabel}
            </Text>
          </Badge>
        ) : null}
      </View>

      <View className="gap-1.5">
        <Text
          size="xs"
          weight="medium"
          numberOfLines={1}
          style={{ color: mutedInk }}
        >
          {reference}
        </Text>
        <Text
          size="xl"
          weight="bold"
          numberOfLines={3}
          className="leading-7"
          style={{ color: ink }}
        >
          {title}
        </Text>
        <Text
          size="sm"
          numberOfLines={2}
          className="leading-5"
          style={{ color: mutedInk }}
        >
          {summary}
        </Text>
      </View>

      <View className="flex-row items-center justify-between gap-3 pt-1">
        <View className="flex-1 flex-row items-center gap-1.5 min-w-0">
          {isAdvisory && item.audience?.trim() ? (
            <MapPin size={14} color={mutedInk} />
          ) : null}
          <Text
            size="xs"
            weight="medium"
            numberOfLines={1}
            ellipsizeMode="tail"
            className="flex-1 leading-4"
            style={{ color: mutedInk }}
          >
            {metaLine}
          </Text>
        </View>
        <View className="flex-row items-center gap-1">
          <Text
            size="sm"
            weight="semibold"
            className="leading-5"
            style={{ color: ink }}
          >
            Read details
          </Text>
          <ArrowRight size={16} color={ink} />
        </View>
      </View>
    </Pressable>
  );
}
