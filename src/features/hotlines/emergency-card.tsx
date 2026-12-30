import { Button } from "@/components/panelui/button";
import { ProgressButton } from "@/components/panelui/progress-button";
import { Text } from "@/components/panelui/text";
import { toast } from "@/components/panelui/toast";
import { useVisualPreview } from "@/context/visual-preview-context";
import { useAppColors } from "@/hooks/use-app-colors";
import { useLocale } from "@/i18n/locale-context";
import * as Clipboard from "expo-clipboard";
import { useFocusEffect } from "expo-router";
import { Copy, Siren } from "lucide-react-native";
import { useCallback, useState } from "react";
import { View } from "react-native";
import { openContact } from "./contact-card";

export function EmergencyCard() {
  const [focused, setFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  const { publicFixtures: fixtures } = useVisualPreview();
  const { locale, t } = useLocale();
  const [destructive] = useAppColors(["destructive"]);
  return (
    <View className="overflow-hidden rounded-lg bg-destructive-soft p-4 gap-3">
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-full bg-background">
          <Siren size={20} color={destructive} />
        </View>
        <View className="flex-1 min-w-0 gap-0.5">
          <Text
            weight="bold"
            size="2xl"
            className="text-destructive leading-7"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            911
          </Text>
          <Text size="xs" className="text-destructive leading-4">
            {t("hotlines.emergencyTitle")}
          </Text>
        </View>
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 rounded-full"
          hitSlop={6}
          accessibilityLabel="Copy emergency number 911"
          onPress={() =>
            void Clipboard.setStringAsync("911")
              .then(() =>
                toast.show({
                  label: locale === "en" ? "911 copied" : t("common.copied"),
                }),
              )
              .catch(() =>
                toast.show({
                  variant: "destructive",
                  label: "Could not copy number",
                }),
              )
          }
        >
          <Copy size={16} color={destructive} />
        </Button>
      </View>
      <ProgressButton
        fullWidth
        variant="destructive"
        holdDuration={1500}
        autoReset
        haptics={true}
        disabled={!focused}
        accessibilityLabel="Hold to open the dialer for 911"
        onComplete={() =>
          fixtures
            ? toast.show({
                label:
                  locale === "en"
                    ? "Dialing disabled in visual fixtures"
                    : t("hotlines.dialingDisabled"),
              })
            : void openContact("tel:911")
        }
      >
        <ProgressButton.Label>{t("hotlines.holdToCall")}</ProgressButton.Label>
        <ProgressButton.Done>
          <Text weight="semibold">
            {locale === "en" ? "Opening dialer" : t("hotlines.openDialer")}
          </Text>
        </ProgressButton.Done>
      </ProgressButton>
    </View>
  );
}
