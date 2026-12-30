import { DataNotice, DataState } from "@/components/data-state";
import { Badge } from "@/components/panelui/badge";
import { Button } from "@/components/panelui/button";
import { Dialog } from "@/components/panelui/dialog";
import { Micro } from "@/components/panelui/micro";
import { Separator } from "@/components/panelui/separator";
import { Switch } from "@/components/panelui/switch";
import { Text } from "@/components/panelui/text";
import { PANELUI_PREVIEW } from "@/constants/panelui-preview";
import { ReportPage } from "@/features/reports/components/report-page";
import { useAppColors } from "@/hooks/use-app-colors";
import { useLocale } from "@/i18n/locale-context";
import { useScopedRead } from "@/hooks/use-scoped-read";
import {
  fetchNotificationSettings,
  registerDevicePushToken,
  saveNotificationSettings,
  type NotificationSettingsResult,
} from "@/services/notification-settings";
import {
  registerForPushNotificationsAsync,
  requestPushNotificationPermissionAsync,
} from "@/services/push-notifications";
import NetInfo from "@react-native-community/netinfo";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { Bell, Zap } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { AppState, Linking, View } from "react-native";
import { profileFixtureSettings } from "./profile-fixtures";
import {
  ProfileGate,
  ProfileNotice,
  useProfileBackGuard,
  useProfileTask,
  type ProfileIdentity,
} from "./profile-ui";

function payload(value: NotificationSettingsResult) {
  return {
    ...value.preferences,
  };
}

export default function AlertsScreen() {
  return (
    <ProfileGate>{(identity) => <Alerts identity={identity} />}</ProfileGate>
  );
}

function Alerts({ identity }: { identity: ProfileIdentity }) {
  const router = useRouter(),
    current = useProfileTask(identity),
    { t } = useLocale(),
    [primary, muted] = useAppColors(["primary", "muted-foreground"]);
  const read = useScopedRead(identity.key, () =>
    identity.fixture
      ? Promise.resolve(profileFixtureSettings)
      : fetchNotificationSettings(identity.key),
  );
  const [draft, setDraft] = useState<NotificationSettingsResult | null>(null),
    [saved, setSaved] = useState(""),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false),
    [retry, setRetry] = useState(0),
    [online, setOnline] = useState(true),
    [permission, setPermission] = useState(
      identity.fixture ? "Allowed" : "Checking",
    ),
    [deviceBusy, setDeviceBusy] = useState(false),
    [deviceError, setDeviceError] = useState(""),
    [discard, setDiscard] = useState(false);
  const [deviceRegistered, setDeviceRegistered] = useState(false);
  const hydrated = useRef<NotificationSettingsResult | null>(null);
  const { data: loaded, busy: loading, reload: refresh } = read;
  const signature = draft ? JSON.stringify(payload(draft)) : "",
    dirty = !!signature && signature !== saved;

  // Hydrate each new server snapshot once while preserving an unsaved draft.
  useEffect(() => {
    if (!loaded || loaded === hydrated.current) return;
    hydrated.current = loaded;
    if (!draft || !dirty) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Hydrate a new server snapshot without replacing unsaved edits.
      setDraft(loaded);
      setSaved(JSON.stringify(payload(loaded)));
    }
  }, [loaded, draft, dirty]);

  useEffect(() => {
    if (identity.fixture) return;
    return NetInfo.addEventListener((s) => {
      setOnline(s.isConnected === true && s.isInternetReachable !== false);
    });
  }, [identity.fixture]);

  useEffect(() => {
    if (online && !identity.fixture) void refresh(true);
  }, [online, identity.fixture, refresh]);

  useEffect(() => {
    if (identity.fixture) return;
    async function check() {
      try {
        const p = await Notifications.getPermissionsAsync();
        if (current())
          setPermission(
            p.granted ? "Allowed" : p.canAskAgain ? "Not allowed" : "Blocked",
          );
      } catch {
        if (current()) setPermission("Unavailable");
      }
    }
    void check();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") void check();
    });
    return () => sub.remove();
  }, [identity.fixture, current]);

  useEffect(() => {
    if (
      !draft ||
      !dirty ||
      saving ||
      error ||
      !online ||
      loading ||
      loaded?.isStale ||
      (PANELUI_PREVIEW && !identity.fixture)
    )
      return;
    const value = payload(draft),
      sig = JSON.stringify(value);
    const timer = setTimeout(() => {
      if (!current()) return;
      setSaving(true);
      void (
        identity.fixture
          ? Promise.resolve({ ...draft, isStale: false })
          : saveNotificationSettings(identity.key, value)
      )
        .then((next) => {
          if (current()) {
            if (!identity.fixture) void refresh(true);
            setSaved(JSON.stringify(payload(next)));
            setDraft((latest) =>
              latest && JSON.stringify(payload(latest)) !== sig ? latest : next,
            );
          }
        })
        .catch((e) => {
          if (current())
            setError(
              e instanceof Error
                ? e.message
                : "Your preferences were not saved. Retry when connected.",
            );
        })
        .finally(() => {
          if (current()) setSaving(false);
        });
    }, 400);
    return () => clearTimeout(timer);
  }, [
    draft,
    dirty,
    saving,
    error,
    online,
    loading,
    loaded?.isStale,
    identity.fixture,
    identity.key,
    current,
    refresh,
    retry,
  ]);

  function leave() {
    if (router.canGoBack()) router.back();
    else router.replace("/profile");
  }
  function back() {
    if (saving || deviceBusy) return;
    if (dirty) {
      setDiscard(true);
      return;
    }
    leave();
  }
  const allowLeave = useProfileBackGuard(saving || deviceBusy || dirty, back);

  function update(
    field: "receivePushNotifications" | "receiveAdvisories",
    value: boolean,
  ) {
    if (saving) return;
    setError("");
    setDraft((d) =>
      d ? { ...d, preferences: { ...d.preferences, [field]: value } } : d,
    );
  }

  async function setup() {
    if (deviceBusy) return;
    setDeviceBusy(true);
    setDeviceError("");
    try {
      if (identity.fixture) {
        setPermission("Allowed");
        setDeviceRegistered(true);
        return;
      }
      if (PANELUI_PREVIEW)
        throw new Error(
          "Live device registration is disabled in this preview.",
        );
      const p = await requestPushNotificationPermissionAsync();
      if (!current()) return;
      setPermission(
        p.granted ? "Allowed" : p.canAskAgain ? "Not allowed" : "Blocked",
      );
      if (!p.granted)
        throw new Error(
          "Enable notifications in device settings to receive alerts.",
        );
      const token = await registerForPushNotificationsAsync();
      if (!current()) return;
      if (!token)
        throw new Error(
          "Device alert setup did not complete. Your saved preferences are kept.",
        );
      const result = await registerDevicePushToken(token);
      if (current() && !result?.ok)
        throw new Error("This device could not be registered. Retry setup.");
      if (current()) setDeviceRegistered(true);
    } catch (e) {
      if (current())
        setDeviceError(
          e instanceof Error ? e.message : "Device alert setup failed.",
        );
    } finally {
      if (current()) setDeviceBusy(false);
    }
  }

  const permissionVariant =
    permission === "Blocked"
      ? "destructive"
      : permission === "Not allowed"
        ? "warning"
        : permission === "Allowed"
          ? "success"
          : "secondary";
  const showSaveMicro =
    saving || loading || error || read.error || dirty || !online || loaded?.isStale;

  return (
    <>
      <ReportPage title={t("account.alerts")} onBack={back}>
        {!draft ? (
          loading ? (
            <DataState
              loading
              loadingLayout="settings"
              title="Loading your notification settings"
            />
          ) : (
            <DataState
              title="Settings couldn’t load"
              description="Connect to load your preferences for the first time. Your saved choices have not been changed."
              actionLabel={t("common.retry")}
              onAction={() => void refresh(true)}
            />
          )
        ) : (
          <View className="gap-5">
            {!online || loaded?.isStale ? (
              <ProfileNotice
                title="Saved view, waiting for connection"
                description={
                  dirty
                    ? "Your changes are kept on this screen. They will save after a fresh server check."
                    : "Last saved settings are shown. Connect and refresh to make changes."
                }
              />
            ) : null}

            <View className="gap-2">
              <Text size="xs" weight="medium" muted className="px-0.5" accessibilityRole="header">
                Receive notifications
              </Text>
              <View className="overflow-hidden rounded-lg bg-card">
                <View className="flex-row items-center gap-3 px-4 py-3.5" style={{ minHeight: 62 }}>
                  <View className="h-9 w-9 items-center justify-center rounded-full bg-accent">
                    <Bell size={18} color={primary} />
                  </View>
                  <View className="flex-1 gap-0.5 min-w-0">
                    <Text size="sm" weight="semibold">
                      {t("profile.pushTitle")}
                    </Text>
                    <Text size="xs" muted>
                      Alerts on this device
                    </Text>
                  </View>
                  <Switch
                    value={draft.preferences.receivePushNotifications}
                    disabled={saving}
                    accessibilityLabel={t("profile.pushTitle")}
                    onValueChange={(v) => update("receivePushNotifications", v)}
                  />
                </View>
                <View className="px-4">
                  <Separator />
                </View>
                <View className="flex-row items-center gap-3 px-4 py-3.5" style={{ minHeight: 62 }}>
                  <View className="h-9 w-9 items-center justify-center rounded-full bg-info-soft">
                    <Zap size={18} color={primary} />
                  </View>
                  <View className="flex-1 gap-0.5 min-w-0">
                    <Text size="sm" weight="semibold">
                      Power advisories
                    </Text>
                    <Text size="xs" muted>
                      Outages and restoration updates
                    </Text>
                  </View>
                  <Switch
                    value={draft.preferences.receiveAdvisories}
                    disabled={saving}
                    accessibilityLabel="Power advisories"
                    onValueChange={(v) => update("receiveAdvisories", v)}
                  />
                </View>
              </View>
              {showSaveMicro ? (
                <Micro
                  floating={false}
                  tone={
                    error || read.error
                      ? "destructive"
                      : dirty || !online || loaded?.isStale
                        ? "warning"
                        : "info"
                  }
                >
                  <Micro.Summary
                    label={
                      saving || loading
                        ? "Saving preferences…"
                        : error || read.error
                          ? t("alerts.saveRetry")
                          : t("alerts.savingOnline")
                    }
                  />
                </Micro>
              ) : (
                <Text size="xs" muted className="px-0.5" accessibilityLiveRegion="polite">
                  {identity.fixture ? "Local preview" : "Preferences saved automatically"}
                </Text>
              )}
            </View>

            <View className="gap-2">
              <Text size="xs" weight="medium" muted className="px-0.5" accessibilityRole="header">
                This device
              </Text>
              <View className="overflow-hidden rounded-lg bg-card">
                <View className="flex-row items-center gap-3 px-4 py-3.5" style={{ minHeight: 54 }}>
                  <Bell size={18} color={muted} />
                  <Text size="sm" weight="medium" className="flex-1">
                    Device permission
                  </Text>
                  <Badge
                    variant={permissionVariant}
                    className="rounded-full px-2.5 py-0.5"
                    labelClassName="text-xs font-medium leading-4"
                  >
                    {permission}
                  </Badge>
                </View>
                <View className="px-4">
                  <Separator />
                </View>
                <View className="px-4 py-2.5">
                  <Button
                    size="sm"
                    variant="ghost"
                    loading={deviceBusy}
                    onPress={() =>
                      permission === "Blocked"
                        ? void Linking.openSettings().catch(() =>
                            setDeviceError(
                              "Open device settings to allow notifications.",
                            ),
                          )
                        : void setup()
                    }
                  >
                    {permission === "Blocked"
                      ? "Open device settings"
                      : permission === "Allowed"
                        ? "Refresh device registration"
                        : "Set up device alerts"}
                  </Button>
                </View>
              </View>
              {deviceError ? (
                <ProfileNotice
                  title="Device setup incomplete"
                  description={deviceError}
                  danger
                />
              ) : null}
              {deviceRegistered &&
              permission === "Allowed" &&
              !deviceBusy &&
              !deviceError ? (
                <Text
                  size="xs"
                  className="px-0.5 text-primary"
                  accessibilityLiveRegion="polite"
                >
                  {identity.fixture
                    ? "Visual fixture; device setup simulated"
                    : "Device alerts are ready"}
                </Text>
              ) : null}
            </View>

            <View className="gap-2">
              <Text size="xs" weight="medium" muted className="px-0.5" accessibilityRole="header">
                {t("alerts.coverageTitle")}
              </Text>
              <Text size="xs" muted className="px-0.5 leading-4">
                Advisory alerts follow each linked account’s saved location and update automatically when changed.
              </Text>
              <View className="overflow-hidden rounded-lg bg-card">
                {identity.account.accounts.map((account, index) => {
                  const coverage = draft.accountCoverage?.find(
                    (item) => item.serviceAccountId === account.id,
                  );
                  const hasFeeders = Boolean(coverage?.feeders.length);
                  const title =
                    account.registeredName && account.accountNumber
                      ? `${account.registeredName} · ••${account.accountNumber.slice(-4)}`
                      : account.accountNumber
                        ? `ALECO · ••${account.accountNumber.slice(-4)}`
                        : account.registeredName || "ALECO account";
                  const feederStatus = hasFeeders
                    ? coverage!.feeders.map((feeder) => feeder.name).join(", ")
                    : !coverage
                      ? "Refresh settings to load this account’s coverage."
                      : !coverage.barangayPsgc
                        ? "Select this account’s location in Account details to turn on local outage alerts."
                        : t("alerts.localUnavailable");
                  return (
                    <View key={account.id}>
                      {index > 0 ? (
                        <View className="px-4">
                          <Separator />
                        </View>
                      ) : null}
                      <View className="gap-1 px-4 py-3.5">
                        <Text size="sm" weight="semibold">
                          {title}
                        </Text>
                        <Text size="xs" muted>
                          {account.address || "No account location selected"}
                        </Text>
                        <Text
                          size="xs"
                          weight={hasFeeders ? "medium" : "normal"}
                          muted={!hasFeeders}
                          className={hasFeeders ? "pt-0.5 text-primary" : "pt-0.5"}
                        >
                          {feederStatus}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
              <Text size="xs" muted className="px-0.5 leading-4">
                Addresses without local outage alerts still receive all general advisories. Report updates are sent to your ALECO account.
              </Text>
            </View>

            <Button variant="outline" onPress={() => router.push("/advisories")}>
              Browse all advisories
            </Button>

            {error ? (
              <>
                <ProfileNotice
                  title="Preferences were not saved"
                  description={error}
                  danger
                />
                <Button
                  variant="outline"
                  onPress={() => {
                    setError("");
                    setRetry((v) => v + 1);
                    void refresh(true);
                  }}
                >
                  Retry saving
                </Button>
              </>
            ) : null}
            {read.error ? (
              <DataNotice
                title="Could not refresh preferences"
                description="Your saved choices and unsaved changes remain in place. Reconnect and refresh before making further changes."
                actionLabel="Refresh settings"
                busy={loading || saving}
                onAction={() => void refresh(true)}
              />
            ) : null}
            {loaded?.isStale && !read.error ? (
              <Button variant="outline" onPress={() => void refresh(true)}>
                Refresh saved settings
              </Button>
            ) : null}
          </View>
        )}
      </ReportPage>

      <Dialog open={discard} onOpenChange={setDiscard}>
        <Dialog.Content>
          <Dialog.Title>Leave unsaved preferences?</Dialog.Title>
          <Dialog.Description>
            These changes are waiting to save. Leaving this screen discards
            them.
          </Dialog.Description>
          <Dialog.Footer>
            <Button variant="outline" onPress={() => setDiscard(false)}>
              Stay here
            </Button>
            <Button
              variant="destructive"
              disabled={saving}
              onPress={() => {
                allowLeave();
                leave();
              }}
            >
              Discard changes
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog>
    </>
  );
}
