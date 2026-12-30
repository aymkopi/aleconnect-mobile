import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Bell,
  ChevronRight,
  FileText,
  House,
  Link,
  Megaphone,
  Phone,
  Plus,
  UserRound,
  type LucideIcon,
} from "lucide-react-native";
import { Platform, Pressable, View } from "react-native";
import { Button } from "@/components/panelui/button";
import { Separator } from "@/components/panelui/separator";
import { Text } from "@/components/panelui/text";
import { useAppGuide } from "@/context/app-guide-context";
import { useGuestAccess } from "@/context/guest-access-context";
import { ReportPage } from "@/features/reports/components/report-page";
import { useAppColors } from "@/hooks/use-app-colors";
import { appGuides } from "./guidance-state";
import { OfflineMapSetup } from "@/features/maps/offline-map-setup";
import { offlineMaps } from "@/services/offline-map-native";
import { nativeMapSetup } from "@/services/native-map-setup";
import { useAuthSession } from "@/hooks/use-auth-session";
import { useLocale } from "@/i18n/locale-context";

const guideIcons = { House, FileText, Plus, Megaphone, Phone, UserRound };

function GuideRow({
  title,
  description,
  Icon,
  onPress,
}: {
  title: string;
  description: string;
  Icon: LucideIcon;
  onPress: () => void;
}) {
  const [primary] = useAppColors(["primary"]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${description}`}
      onPress={onPress}
      className="flex-row items-center gap-3 px-4 py-3.5"
      style={{ minHeight: 62 }}
    >
      <View className="h-9 w-9 items-center justify-center rounded-full bg-accent">
        <Icon size={18} color={primary} />
      </View>
      <View className="flex-1 gap-0.5 min-w-0">
        <Text size="sm" weight="semibold">
          {title}
        </Text>
        <Text size="xs" muted className="leading-4">
          {description}
        </Text>
      </View>
      <ChevronRight size={16} color={primary} />
    </Pressable>
  );
}

export function AppGuideScreen() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const { guest } = useGuestAccess();
  const { startGuide } = useAppGuide();
  const guides = appGuides.filter((guide) => !guest || guide.public);

  return (
    <ReportPage
      title="App guide"
      onBack={() =>
        router.canGoBack() ? router.back() : router.replace("/profile/help")
      }
      footer={
        <Button
          variant="ghost"
          fullWidth
          onPress={() => router.dismissTo("/home")}
        >
          {locale === "en" ? "Back to Home" : t("recovery.goHome")}
        </Button>
      }
    >
      <View className="gap-4">
        <Text size="sm" muted className="leading-5">
          Choose a walkthrough to follow along, or stop whenever you like.
        </Text>
        <View className="overflow-hidden rounded-lg bg-card">
          {guides.map((guide, index) => (
            <View key={guide.id}>
              {index > 0 ? (
                <View className="px-4">
                  <Separator />
                </View>
              ) : null}
              <GuideRow
                title={guide.title}
                description={guide.summary}
                Icon={guideIcons[guide.icon]}
                onPress={() => startGuide(guide.id)}
              />
            </View>
          ))}
        </View>
      </View>
    </ReportPage>
  );
}

export function AccountSetupScreen() {
  const router = useRouter();
  const { t } = useLocale();
  const { session } = useAuthSession();
  const [mapReady, setMapReady] = useState(Platform.OS === "web");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function finish() {
    setChecking(true);
    try {
      if (
        Platform.OS !== "web" &&
        (await offlineMaps().status()).state !== "ready"
      ) {
        setMapReady(false);
        setError("Finish downloading the Albay map to complete setup.");
        return;
      }
      if (Platform.OS !== "web")
        await nativeMapSetup.finish(session?.user.id ?? "");
      router.dismissTo("/home");
    } catch {
      setMapReady(false);
      setError(
        "The Albay map could not be verified. Resume setup and try again.",
      );
    } finally {
      setChecking(false);
    }
  }

  return (
    <ReportPage
      title="Account setup"
      onBack={() =>
        router.canGoBack() ? router.back() : router.replace("/profile/help")
      }
      footer={
        <>
          <Button
            fullWidth
            disabled={!mapReady}
            loading={checking}
            onPress={() => void finish()}
          >
            {t("auth.finishSetup")}
          </Button>
          <Button
            fullWidth
            variant="outline"
            onPress={() => router.push("/guide")}
          >
            {t("auth.exploreWithGuide")}
          </Button>
        </>
      }
    >
      <View className="gap-5">
        <View className="gap-1">
          <Text size="xl" weight="bold" accessibilityRole="header">
            Set up at your pace
          </Text>
          <Text size="sm" muted className="leading-5">
            Download the Albay map while reviewing your profile. The profile
            checks are optional.
          </Text>
        </View>

        <OfflineMapSetup onReady={setMapReady} />
        {error ? (
          <Text
            size="sm"
            className="text-destructive"
            accessibilityLiveRegion="polite"
          >
            {error}
          </Text>
        ) : null}

        <View className="gap-2">
          <Text size="xs" weight="medium" muted className="px-0.5">
            Optional checklist
          </Text>
          <View className="overflow-hidden rounded-lg bg-card">
            <GuideRow
              title="Review your profile"
              description="Photo, contact details, and home location"
              Icon={UserRound}
              onPress={() => router.push("/profile/details")}
            />
            <View className="px-4">
              <Separator />
            </View>
            <GuideRow
              title="Service accounts"
              description="Check your account or link another one"
              Icon={Link}
              onPress={() => router.push("/profile/accounts")}
            />
            <View className="px-4">
              <Separator />
            </View>
            <GuideRow
              title={t("account.alerts")}
              description="Choose updates and device alerts"
              Icon={Bell}
              onPress={() => router.push("/notification-settings")}
            />
          </View>
          <Text size="xs" muted className="px-0.5 leading-4">
            Profile and account changes still require password confirmation.
          </Text>
        </View>
      </View>
    </ReportPage>
  );
}
