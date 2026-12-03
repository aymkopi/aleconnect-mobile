import type { ReactNode } from "react";
import { Pressable, View, useWindowDimensions } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { Text } from "@/components/panelui/text";
import { useAppColors } from "@/hooks/use-app-colors";

const TITLE_LINE_HEIGHT = 20;
const STANDARD_TITLE_LINES = 2;

export function ActivityCard({ reference, title, metadata, footer, badge, badgeLabel, unread = false, height, onPress, accessibilityLabel }: {
  reference: string;
  title: string;
  metadata: string;
  footer?: string;
  badge?: ReactNode;
  badgeLabel?: string;
  unread?: boolean;
  height?: number;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  const [primary] = useAppColors(["primary"]);
  const { fontScale } = useWindowDimensions();
  const compact = height !== undefined;
  const largeText = fontScale > 1.15;
  const detail = footer?.trim();
  const lines = compact ? 1 : largeText ? undefined : 2;
  // Home already fixes the card height. Keep large-text list titles free to wrap.
  const reserveTitleSpace = !compact && !largeText;
  const titleMinHeight = reserveTitleSpace
    ? STANDARD_TITLE_LINES * Math.ceil(TITLE_LINE_HEIGHT * Math.max(1, fontScale))
    : undefined;
  const label = [reference, badgeLabel, title, metadata, detail, unread ? "Unread report update" : undefined]
    .filter(Boolean).join(", ");
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label}
    onPress={onPress} style={{ height }}
    className={unread ? "rounded-xl bg-notification-unread p-3 gap-1 justify-center" : "rounded-xl bg-card p-3 gap-1 justify-center"}>
    <View className="flex-row items-center gap-2">
      <Text size="xs" muted className="flex-1 min-w-0" numberOfLines={1}>{reference}</Text>
      {badge}
      {unread ? <View className="h-1.5 w-1.5 rounded-full bg-primary" accessibilityElementsHidden importantForAccessibility="no" /> : null}
    </View>
    <Text weight="bold" numberOfLines={compact && detail ? 1 : largeText && !compact ? undefined : STANDARD_TITLE_LINES}
      style={{ fontSize: 16, lineHeight: TITLE_LINE_HEIGHT, minHeight: titleMinHeight, includeFontPadding: reserveTitleSpace ? false : undefined, flexShrink: 1 }}>
      {title}
    </Text>
    {detail ? <Text size="xs" muted numberOfLines={lines}>{metadata}</Text> : null}
    <View className="flex-row items-center gap-2">
      <Text size="xs" muted className="flex-1 min-w-0" numberOfLines={lines}>{detail || metadata}</Text>
      <ChevronRight size={18} color={primary} style={{ flexShrink: 0 }} />
    </View>
  </Pressable>;
}
