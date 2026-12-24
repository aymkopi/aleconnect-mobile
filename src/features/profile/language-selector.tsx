import { View } from "react-native";
import { Button } from "@/components/panelui/button";
import { Text } from "@/components/panelui/text";
import { useLocale } from "@/i18n/locale-context";
import { APP_LOCALE_LABELS, type AppLocale } from "@/i18n/messages";

const LOCALES: readonly AppLocale[] = ["en", "fil", "bcl"];

export function LanguageSelector() {
  const { locale, setLocale, t } = useLocale();
  return (
    <View className="gap-2 rounded-xl bg-card p-3">
      <Text weight="semibold" size="sm">
        {t("common.language")}
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {LOCALES.map((code) => (
          <Button
            key={code}
            size="sm"
            variant={locale === code ? "primary" : "outline"}
            accessibilityState={{ selected: locale === code }}
            accessibilityLabel={APP_LOCALE_LABELS[code]}
            onPress={() => void setLocale(code)}
          >
            {APP_LOCALE_LABELS[code]}
          </Button>
        ))}
      </View>
    </View>
  );
}
