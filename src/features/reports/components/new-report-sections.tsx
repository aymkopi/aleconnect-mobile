import { View } from "react-native";
import {
  Activity,
  CircleEllipsis,
  ClipboardCheck,
  Gauge,
  Lightbulb,
  Pencil,
  Plug,
  PowerOff,
  Scissors,
  TriangleAlert,
  ZapOff,
  Cpu,
  type LucideIcon,
} from "lucide-react-native";

import { Button } from "@/components/panelui/button";
import { Text } from "@/components/panelui/text";
import { useAppColors } from "@/hooks/use-app-colors";
import type { ComplaintFormState } from "../data";

export const stepLabels = [
  "Account",
  "Issue & type",
  "Location",
  "Details",
  "Photos",
  "Review",
];

export const categoryIcons: LucideIcon[] = [
  ZapOff,
  Activity,
  Plug,
  TriangleAlert,
  Gauge,
  Scissors,
  PowerOff,
  Lightbulb,
  Cpu,
  CircleEllipsis,
  ClipboardCheck,
];

export const fixtureImages = [
  require("@/assets/aleconnect/report-evidence-1.png"),
  require("@/assets/aleconnect/report-evidence-2.png"),
  require("@/assets/aleconnect/report-evidence-3.png"),
];

export function Heading({
  children,
  description,
}: {
  children: string;
  description?: string;
}) {
  return (
    <View className="gap-1">
      <Text
        accessibilityRole="header"
        style={{
          fontFamily: "PlusJakartaSans_600SemiBold",
          fontSize: 22,
          lineHeight: 30,
        }}
      >
        {children}
      </Text>
      {description ? (
        <Text size="sm" muted>
          {description}
        </Text>
      ) : null}
    </View>
  );
}

export function EditRow({
  title,
  onPress,
}: {
  title: string;
  onPress: () => void;
}) {
  const [primary] = useAppColors(["primary"]);
  return (
    <View className="flex-row items-center justify-between gap-3">
      <Text size="sm" weight="semibold" className="flex-1">
        {title}
      </Text>
      <Button
        size="sm"
        variant="ghost"
        onPress={onPress}
        accessibilityLabel={`Edit ${title}`}
        startContent={<Pencil size={14} color={primary} />}
      >
        Edit
      </Button>
    </View>
  );
}

export function draftHasContent(form: ComplaintFormState) {
  return Boolean(
    form.categoryId ||
    form.typeId ||
    form.categoryDescription ||
    form.typeDescription ||
    form.desiredAction ||
    form.currentRegisteredName ||
    form.requestedRegisteredName ||
    form.photoUploads.length ||
    !form.useHomeAddress,
  );
}
