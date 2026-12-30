import type { ReactNode } from "react";
import { Pressable, View, useWindowDimensions, type GestureResponderEvent } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { Badge } from "@/components/panelui/badge";
import { Text } from "@/components/panelui/text";
import { useAppColors } from "@/hooks/use-app-colors";

const TITLE_STYLE = { lineHeight: 22, includeFontPadding: false };
const LABEL_STYLE = { lineHeight: 16, includeFontPadding: false };

export function ActivityCard({ reference, title, metadata, footer, badge, badgeLabel, unread = false, height, onContentHeight, onPress, onPressIn, accessibilityLabel }: {
  reference: string;
  title: string;
  metadata: string;
  footer?: string;
  badge?: ReactNode;
  badgeLabel?: string;
  unread?: boolean;
  height?: number;
  onContentHeight?: (height: number) => void;
  onPress: (event: GestureResponderEvent) => void;
  onPressIn?: (event: GestureResponderEvent) => void;
  accessibilityLabel?: string;
}) {
  const [primary] = useAppColors(["primary"]);
  const { fontScale } = useWindowDimensions();
  const detail = footer?.trim();
  const lines = fontScale > 1.15 ? undefined : 2;
  const footerLines = fontScale > 1.15 ? undefined : 1;
  const label = [reference, badgeLabel, title, metadata, detail, unread ? "Unread report update" : undefined]
    .filter(Boolean).join(", ");
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label}
    onPressIn={onPressIn} onPress={onPress} style={{ minHeight: height }}
    className={unread ? "rounded-lg bg-notification-unread p-3 gap-1" : "rounded-lg bg-card p-3 gap-1"}>
    <View className="gap-1" onLayout={onContentHeight ? ({ nativeEvent }) => onContentHeight(Math.ceil(nativeEvent.layout.height) + 24) : undefined}>
    <View className="flex-row items-center gap-2">
      <Text size="xs" muted className="flex-1 min-w-0" numberOfLines={1} style={LABEL_STYLE}>{reference}</Text>
      {badge}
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
    <Text size="base" weight="bold" numberOfLines={lines} style={TITLE_STYLE}>
      {title}
    </Text>
    {detail ? <Text size="xs" muted numberOfLines={lines} style={LABEL_STYLE}>{metadata}</Text> : null}
    <View className="flex-row items-center gap-2">
      <Text size="xs" muted className="flex-1 min-w-0" numberOfLines={footerLines} ellipsizeMode="tail" style={LABEL_STYLE}>{detail || metadata}</Text>
      <ChevronRight size={16} color={primary} style={{ flexShrink: 0 }} />
    </View>
    </View>
  </Pressable>;
}
