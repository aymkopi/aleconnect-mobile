import { AlertTriangle } from "lucide-react-native";
import { View } from "react-native";
import { Text } from "@/components/panelui/text";
import { useLocale } from "@/i18n/locale-context";

const HAZARD_PATTERN = /wire|line|pole|spark|fire|transformer|shock|flood|fallen|live/i;

export function isElectricalHazardCategory(label: string | null | undefined): boolean {
  return Boolean(label && HAZARD_PATTERN.test(label));
}

export function HazardSafetyCard({ visible }: { visible: boolean }) {
  const { t } = useLocale();
  if (!visible) return null;

  return (
    <View
      accessibilityRole="alert"
      className="gap-2 rounded-xl border border-warning/40 bg-warning/10 p-3.5"
    >
      <View className="flex-row items-center gap-2">
        <AlertTriangle size={18} color="#b45309" />
        <Text weight="semibold" size="sm">
          {t("safety.title")}
        </Text>
      </View>
      <Text size="xs">• {t("safety.stayClear")}</Text>
      <Text size="xs">• {t("safety.noWater")}</Text>
      <Text size="xs">• {t("safety.callEmergency")}</Text>
    </View>
  );
}
