import { useLocalSearchParams, useRouter } from "expo-router";
import { Button } from "@/components/panelui/button";
import { DataState, DataNotice } from "@/components/data-state";
import { Text } from "@/components/panelui/text";
import { ReportPage } from "@/features/reports/components/report-page";
import { useScopedRead } from "@/hooks/use-scoped-read";
import { useManualRefresh } from "@/hooks/use-manual-refresh";
import { useLocale } from "@/i18n/locale-context";
import { fetchNotifications } from "@/services/notifications";
import { manilaNotificationGroupTitle } from "@/utils/manila-time";
import { notificationFixtureNow, notificationFixtures } from "./fixtures";
import { findOwnNotification, notificationContext, notificationIsAuthorized, notificationTime } from "./presentation";
import { NotificationGate, NotificationNotice } from "./notification-ui";
import { useNotificationAccess, type NotificationAccess } from "./use-notifications";

export default function NotificationScreen() {
  const access = useNotificationAccess();
  const { locale, t } = useLocale();
  return <NotificationGate access={access} title={locale === "en" ? "Notification" : t("notifications.title")}><NotificationMessage key={access.key} access={access} /></NotificationGate>;
}

function NotificationMessage({ access }: { access: NotificationAccess }) {
  const router = useRouter();
  const { locale, t } = useLocale();
  const params = useLocalSearchParams<{ id?: string; preview?: string }>();
  const id = typeof params.id === "string" ? params.id : "";
  const preview = access.fixtures && typeof params.preview === "string" ? params.preview : null;
  const read = useScopedRead(access.key && !access.fixtures ? JSON.stringify([access.key, id]) : null, async (force) => {
    try {
      const result = await findOwnNotification(id, async (cursor) => {
        const page = await fetchNotifications({ ...access.options, force: !cursor && force, cursor, limit: 50 });
        return { ...page, notifications: page.notifications.filter((row) => access.account && notificationIsAuthorized(row, access.account)) };
      }, access.isCurrent);
      return { ...result, signIn: false };
    } catch (error) {
      if ([401, 403, 409].includes((error as { status?: number })?.status ?? 0)) return { item: null, isStale: false, signIn: true };
      throw error;
    }
  });
  const { refresh } = useManualRefresh(
    "notifications",
    access.fixtures ? "fixture" : access.account?.identityUserId ?? access.options.userId,
    () => access.fixtures ? undefined : read.reload(true),
    !access.fixtures && read.busy,
  );
  const item = access.fixtures ? preview === "unavailable" || preview === "loading" ? null : notificationFixtures.find((row) => row.id === (id || "fixture-message")) ?? null : read.data?.item;
  const busy = read.busy && !item || preview === "loading";
  const unavailable = !busy && !item;
  const reference = access.fixtures ? notificationFixtureNow : new Date();
  return <ReportPage title={locale === "en" ? "Notification" : t("notifications.title")} onBack={() => router.dismissTo("/notifications")} footer={<>
    {read.data?.signIn ? <Button className="min-h-12 rounded-2xl" onPress={() => router.push("/sign-in")}>{t("auth.signInTitle")}</Button> : item ? <Button className="min-h-12 rounded-2xl" onPress={() => router.push("/hotlines")}>{t("auth.contactAleco")}</Button> : null}
    <Button variant="outline" className="min-h-12 rounded-2xl" onPress={() => router.dismissTo("/notifications")}>{locale === "en" ? "Back to notifications" : t("common.back")}</Button>
  </>}>
    {busy ? <DataState loading loadingLayout="detail" title="Loading your notification" /> : read.error && !item ? <DataState title="This notification couldn’t load" description="Reconnect and retry. Your inbox is still available." actionLabel={t("common.retry")} onAction={refresh} /> : <>
      <Text accessibilityRole="header" style={{ fontFamily: "PlusJakartaSans_600SemiBold", fontSize: 18, lineHeight: 26 }}>{unavailable ? "This update can’t be opened" : "An update from ALECO"}</Text>
      {item ? <>
        <NotificationNotice title={item.title}>ALECO has shared a message for your account.</NotificationNotice>
        {item.description ? <Text muted size="sm" style={{ lineHeight: 20 }}>{item.description}</Text> : null}
        <Text size="sm" weight="medium">{notificationContext(item)}</Text>
        <Text muted size="xs">Received {manilaNotificationGroupTitle(item.createdAt, reference).toLocaleLowerCase()}, {notificationTime(item, reference)}</Text>
        {read.data?.isStale ? <NotificationNotice title="Showing a saved notification">Connect and refresh the inbox to confirm this update.</NotificationNotice> : null}
      </> : <NotificationNotice title={read.error ? "The message could not load" : "The linked item is unavailable"}>{read.error || "Return to your notifications, or sign in with the intended account to view its updates."}</NotificationNotice>}
      {read.error && item ? <DataNotice title="Could not refresh this notification" description="Your loaded notification remains visible. Reconnect and refresh for the latest information." actionLabel={locale === "en" ? "Refresh notification" : t("common.refresh")} busy={read.busy} onAction={refresh} /> : null}
    </>}
  </ReportPage>;
}
