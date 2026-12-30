import { useState } from "react";
import { Linking, Pressable, View } from "react-native";
import { type Href, useRouter } from "expo-router";
import {
  BookOpen,
  ChevronRight,
  FileText,
  Globe,
  LifeBuoy,
  MessageCircle,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from "lucide-react-native";
import Constants from "expo-constants";
import { Button } from "@/components/panelui/button";
import { Separator } from "@/components/panelui/separator";
import { Text } from "@/components/panelui/text";
import { ReportPage } from "@/features/reports/components/report-page";
import { useAppColors } from "@/hooks/use-app-colors";
import { useLocale } from "@/i18n/locale-context";
import { useGuestAccess } from "@/context/guest-access-context";
import { LegalDocumentScreen } from "@/features/legal/legal-document-screen";
import { ProfileNotice } from "./profile-ui";

function SupportRow({
  label,
  description,
  Icon,
  iconBg = "bg-accent",
  onPress,
}: {
  label: string;
  description: string;
  Icon: LucideIcon;
  iconBg?: string;
  onPress: () => void;
}) {
  const [primary] = useAppColors(["primary"]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}. ${description}`}
      onPress={onPress}
      className="flex-row items-center gap-3 px-4 py-3.5"
      style={{ minHeight: 62 }}
    >
      <View
        className={`h-9 w-9 items-center justify-center rounded-full ${iconBg}`}
      >
        <Icon size={18} color={primary} />
      </View>
      <View className="flex-1 gap-0.5 min-w-0">
        <Text size="sm" weight="semibold">
          {label}
        </Text>
        <Text size="xs" muted>
          {description}
        </Text>
      </View>
      <ChevronRight size={16} color={primary} />
    </Pressable>
  );
}

function SupportGroup({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <View className="gap-2">
      {title ? (
        <Text
          size="xs"
          weight="medium"
          muted
          className="px-0.5"
          accessibilityRole="header"
        >
          {title}
        </Text>
      ) : null}
      <View className="overflow-hidden rounded-lg bg-card">{children}</View>
    </View>
  );
}

export function SupportScreen({
  kind,
  returnToReport = false,
}: {
  kind: "help" | "about" | "privacy" | "terms";
  returnToReport?: boolean;
}) {
  const { guest } = useGuestAccess();
  const { t } = useLocale();
  const router = useRouter();
  const [primary] = useAppColors(["primary"]);
  const [error, setError] = useState("");

  if (kind === "privacy" || kind === "terms") {
    return (
      <LegalDocumentScreen
        kind={kind}
        returnToReport={returnToReport && !guest}
      />
    );
  }

  const title = {
    help: t("account.help"),
    about: t("account.about"),
  }[kind];

  async function open(url: string) {
    try {
      await Linking.openURL(url);
    } catch {
      setError("This link could not open. Try again or contact ALECO.");
    }
  }

  return (
    <ReportPage
      title={title}
      onBack={() =>
        router.canGoBack()
          ? router.back()
          : router.replace(returnToReport ? "/reports" : "/profile")
      }
      footer={
        returnToReport ? (
          <Button
            variant="outline"
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/reports")
            }
          >
            Back to report
          </Button>
        ) : undefined
      }
    >
      {kind === "about" ? (
        <View className="gap-5">
          <View className="gap-1">
            <Text size="xl" weight="bold" accessibilityRole="header">
              Closer to your service
            </Text>
            <Text size="sm" muted className="leading-5">
              ALEConnect helps ALECO consumers report service concerns, follow
              updates, and find official contacts.
            </Text>
          </View>
          <SupportGroup>
            <SupportRow
              label={t("auth.contactAleco")}
              description="Consumer services and official channels"
              Icon={LifeBuoy}
              onPress={() => router.push("/profile/help" as Href)}
            />
            <View className="px-4">
              <Separator />
            </View>
            <SupportRow
              label="Terms of Use"
              description="Rules for using ALEConnect"
              Icon={FileText}
              onPress={() => router.push("/profile/terms" as Href)}
            />
            <View className="px-4">
              <Separator />
            </View>
            <SupportRow
              label="Privacy Policy"
              description="How your information is handled"
              Icon={ShieldCheck}
              iconBg="bg-info-soft"
              onPress={() => router.push("/profile/privacy" as Href)}
            />
          </SupportGroup>
          <Text size="xs" muted className="text-center">
            ALEConnect version{" "}
            {Constants.expoConfig?.extra?.releaseVersion ??
              Constants.expoConfig?.version ??
              "1.0.0"}
          </Text>
        </View>
      ) : (
        <View className="gap-5">
          <View className="gap-1">
            <Text size="xl" weight="bold" accessibilityRole="header">
              How can we help?
            </Text>
            <Text size="sm" muted className="leading-5">
              Find official contacts and get help with your ALECO service
              account.
            </Text>
          </View>

          <SupportGroup title="In ALEConnect">
            <SupportRow
              label="App guide"
              description="Quick walkthroughs for reporting and tracking"
              Icon={BookOpen}
              onPress={() => router.push("/guide")}
            />
            {!guest ? (
              <>
                <View className="px-4">
                  <Separator />
                </View>
                <SupportRow
                  label="Account setup"
                  description="Review your profile, accounts, and alerts"
                  Icon={UserRound}
                  onPress={() => router.push("/profile/setup")}
                />
                <View className="px-4">
                  <Separator />
                </View>
                <SupportRow
                  label={t("profile.feedbackTitle")}
                  description="Send a suggestion or report an app problem"
                  Icon={MessageCircle}
                  iconBg="bg-info-soft"
                  onPress={() => router.push("/profile/feedback")}
                />
              </>
            ) : null}
          </SupportGroup>

          <SupportGroup title="Contact ALECO">
            <SupportRow
              label="Call ALECO"
              description="View official hotlines and contact details"
              Icon={LifeBuoy}
              iconBg="bg-info-soft"
              onPress={() => router.push("/hotlines")}
            />
            <View className="px-4">
              <Separator />
            </View>
            <SupportRow
              label="ALECO website"
              description="Consumer services and organization info"
              Icon={Globe}
              onPress={() => void open("https://web.alecoinc.com.ph/")}
            />
            <View className="px-4">
              <Separator />
            </View>
            <SupportRow
              label="ALECO on Facebook"
              description="Official updates from ALECO"
              Icon={MessageCircle}
              onPress={() =>
                void open("https://www.facebook.com/albayelectric")
              }
            />
          </SupportGroup>

          <View className="rounded-lg bg-info-soft p-4 gap-1.5">
            <View className="flex-row items-center gap-2">
              <ShieldCheck size={18} color={primary} />
              <Text size="sm" weight="semibold">
                Account or password help
              </Text>
            </View>
            <Text size="xs" muted className="leading-4">
              Have your ALECO account number ready when you contact consumer
              services. Never share your password in a report or message.
            </Text>
          </View>
        </View>
      )}
      {error ? (
        <ProfileNotice title="Link unavailable" description={error} danger />
      ) : null}
    </ReportPage>
  );
}
