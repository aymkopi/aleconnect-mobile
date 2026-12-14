import type { ReactNode } from "react";
import { Pressable, View, useWindowDimensions } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { Text } from "@/components/panelui/text";
import { useAppColors } from "@/hooks/use-app-colors";

const TITLE_STYLE = { fontSize: 16, lineHeight: 20, includeFontPadding: false };
const LABEL_STYLE = { lineHeight: 16, includeFontPadding: false };

export function ActivityCard({ reference, title, metadata, footer, badge, badgeLabel, unread = false, height, onContentHeight, onPress, accessibilityLabel }: {
  reference: string;
  title: string;
  metadata: string;
  footer?: string;
  badge?: ReactNode;
  badgeLabel?: string;
  unread?: boolean;
  height?: number;
  onContentHeight?: (height: number) => void;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  const [primary] = useAppColors(["primary"]);
  const { fontScale } = useWindowDimensions();
  const detail = footer?.trim();
  const lines = fontScale > 1.15 ? undefined : 2;
  const label = [reference, badgeLabel, title, metadata, detail, unread ? "Unread report update" : undefined]
    .filter(Boolean).join(", ");
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label}
    onPress={onPress} style={{ minHeight: height }}
    className={unread ? "rounded-xl bg-notification-unread p-3 gap-1" : "rounded-xl bg-card p-3 gap-1"}>
    <View className="gap-1" onLayout={onContentHeight ? ({ nativeEvent }) => onContentHeight(Math.ceil(nativeEvent.layout.height) + 24) : undefined}>
    <View className="flex-row items-center gap-2">
      <Text size="xs" muted className="flex-1 min-w-0" numberOfLines={1} style={LABEL_STYLE}>{reference}</Text>
      {badge}
      {unread ? <View className="h-1.5 w-1.5 rounded-full bg-primary" accessibilityElementsHidden importantForAccessibility="no" /> : null}
    </View>
    <Text weight="bold" numberOfLines={lines} style={TITLE_STYLE}>
      {title}
    </Text>
    {detail ? <Text size="xs" muted numberOfLines={lines} style={LABEL_STYLE}>{metadata}</Text> : null}
    <View className="flex-row items-center gap-2">
      <Text size="xs" muted className="flex-1 min-w-0" numberOfLines={lines} style={LABEL_STYLE}>{detail || metadata}</Text>
      <ChevronRight size={16} color={primary} style={{ flexShrink: 0 }} />
    </View>
    </View>
  </Pressable>;
}
