import { useEffect, useState } from "react";
import { Platform, View } from "react-native";
import { CalendarClock, CheckCircle2, CloudOff } from "lucide-react-native";
import { Text } from "@/components/panelui/text";
import { Button } from "@/components/panelui/button";
import { Micro } from "@/components/panelui/micro";
import { Separator } from "@/components/panelui/separator";
import { Spinner } from "@/components/panelui/spinner";
import { useAppColors } from "@/hooks/use-app-colors";
import { MANILA_LOCALE, MANILA_TIME_ZONE } from "@/utils/manila-time";
import { createConsumerUpdateId } from "@/features/reports/consumer-updates-contract";
import {
  fetchAdvisoryReminders,
  readReminderChoice,
  saveReminderChoice,
  sendAdvisoryReminder,
  discardReminderChoice,
  type ReminderScope,
  type ReminderChoice,
  type ReminderPage,
} from "@/services/advisory-reminders";
import { registerForPushNotificationsAsync } from "@/services/push-notifications";
import {
  fetchNotificationSettings,
  registerDevicePushToken,
} from "@/services/notification-settings";
import { reminderAvailability, type ReminderOccurrence } from "./reminder-contract";
import { useLocale } from "@/i18n/locale-context";
import { consumerIntentToken } from "@/services/consumer-intent";

function formatReadableOccurrence(
  row: ReminderOccurrence,
  timeTbaLabel = "Time to be announced",
): { dateLabel: string; timeLabel: string } {
  const startIso = row.startTime
    ? `${row.date}T${row.startTime}:00+08:00`
    : `${row.date}T00:00:00+08:00`;
  const startMs = Date.parse(startIso);
  const dateFmt = new Intl.DateTimeFormat(MANILA_LOCALE, {
    timeZone: MANILA_TIME_ZONE,
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const timeFmt = new Intl.DateTimeFormat(MANILA_LOCALE, {
    timeZone: MANILA_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  if (!Number.isFinite(startMs)) {
    return {
      dateLabel: row.date,
      timeLabel: row.startTime
        ? `${row.startTime}${row.endTime ? ` – ${row.endTime}` : ""}`
        : timeTbaLabel,
    };
  }
  const startDateLabel = dateFmt.format(startMs);
  if (!row.startTime) {
    return { dateLabel: startDateLabel, timeLabel: timeTbaLabel };
  }
  const startTimeLabel = timeFmt.format(startMs);
  if (!row.endTime) {
    return { dateLabel: startDateLabel, timeLabel: `${startTimeLabel} PHT` };
  }
  const endDateStr = row.endDate ?? row.date;
  const endMs = Date.parse(`${endDateStr}T${row.endTime}:00+08:00`);
  if (!Number.isFinite(endMs)) {
    return {
      dateLabel: startDateLabel,
      timeLabel: `${startTimeLabel} – ${row.endTime} PHT`,
    };
  }
  const endTimeLabel = timeFmt.format(endMs);
  if (endDateStr === row.date) {
    return {
      dateLabel: startDateLabel,
      timeLabel: `${startTimeLabel} – ${endTimeLabel} PHT`,
    };
  }
  const endShortDate = new Intl.DateTimeFormat(MANILA_LOCALE, {
    timeZone: MANILA_TIME_ZONE,
    month: "short",
    day: "numeric",
  }).format(endMs);
  return {
    dateLabel: `${startDateLabel} – ${endShortDate}`,
    timeLabel: `${startTimeLabel} – ${endTimeLabel} PHT`,
  };
}

export function AdvisoryReminderSection({
  advisoryId,
  occurrences,
  scope,
  available,
}: {
  advisoryId: string;
  occurrences: readonly ReminderOccurrence[];
  scope: ReminderScope;
  available: boolean;
}) {
  const { t } = useLocale();
  const [primary, success, warning] = useAppColors([
    "primary",
    "success",
    "warning",
  ]);
  const [page, setPage] = useState<ReminderPage | null>(null);
  const [pending, setPending] = useState<Record<string, ReminderChoice>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let current = true;
    void Promise.all(
      occurrences.map(
        async (row) =>
          [row.id, await readReminderChoice(scope, advisoryId, row.id)] as const,
      ),
    )
      .then((rows) => {
        if (current)
          setPending(
            Object.fromEntries(
              rows.filter(
                (row): row is readonly [string, ReminderChoice] => row[1] !== null,
              ),
            ),
          );
      })
      .catch(() => {
        if (current) setError("Saved reminder choices could not load.");
      });
    if (available)
      void fetchAdvisoryReminders(advisoryId, scope.serviceAccountId)
        .then((value) => {
          if (current) {
            setPage(value);
            setError("");
          }
        })
        .catch(() => {
          if (current)
            setError("Reminders could not refresh. Saved choices are kept.");
        });
    return () => {
      current = false;
    };
  }, [advisoryId, scope, occurrences, available, refreshKey]);

  async function send(row: ReminderOccurrence) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    const choice = pending[row.id] ?? {
      clientMutationId: createConsumerUpdateId(),
      advisoryId,
      occurrenceId: row.id,
      serviceAccountId: scope.serviceAccountId,
      accessRevision: scope.accessRevision,
      enabled: !page?.subscriptions.some(
        (s) => s.occurrenceId === row.id && s.enabled,
      ),
      leadMinutes: 60 as const,
    };
    try {
      await saveReminderChoice(scope, choice);
      setPending((before) => ({ ...before, [row.id]: choice }));
      await sendAdvisoryReminder(scope, choice);
      setPending((before) => {
        const next = { ...before };
        delete next[row.id];
        return next;
      });
      setNotice(
        choice.enabled
          ? "Reminder saved. Alerts use your current notification settings."
          : "Reminder cancelled.",
      );
      setRefreshKey((v) => v + 1);
      if (choice.enabled && Platform.OS !== "web") {
        const settings = await fetchNotificationSettings(scope.identityUserId);
        if (
          !settings.preferences.receivePushNotifications ||
          !settings.preferences.receiveAdvisories
        )
          setNotice(
            "Reminder saved. Enable push and advisory alerts in Notification settings to receive it.",
          );
        else {
          const token = await registerForPushNotificationsAsync();
          if (token)
            await registerDevicePushToken(token, await consumerIntentToken(scope));
          else
            setNotice(
              "Reminder saved. This device has no notification permission or registered push token. Check Notification settings.",
            );
        }
      }
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "We couldn’t confirm your reminder yet. Your choice is saved—tap to try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function discard(id: string) {
    try {
      await discardReminderChoice(scope, advisoryId, id);
      setPending((before) => {
        const next = { ...before };
        delete next[id];
        return next;
      });
      setRefreshKey((v) => v + 1);
    } catch {
      setError("The saved choice could not be removed.");
    }
  }

  if (!occurrences.length) return null;

  return (
    <View accessibilityLabel="Official schedule and reminders">
      {occurrences.map((row, index) => {
        const state = reminderAvailability(row);
        const saved = page?.subscriptions.some(
          (s) => s.occurrenceId === row.id && s.enabled,
        );
        const choice = pending[row.id];
        const { dateLabel, timeLabel } = formatReadableOccurrence(
          row,
          t("advisories.timeTba"),
        );
        const reason =
          state === "cancelled"
            ? t("advisories.reminderCancelled")
            : state === "date_only"
              ? t("advisories.timeTba")
              : state === "too_late"
                ? t("advisories.reminderTooLate")
                : "This notice doesn’t apply to your selected account.";
        const showMicro = busy || Boolean(choice) || Boolean(saved);
        return (
          <View key={row.id}>
            {index > 0 ? (
              <View className="px-4">
                <Separator />
              </View>
            ) : null}
            <View className="gap-2.5 px-4 py-3.5">
              <View className="flex-row items-start gap-3">
                <View className="mt-0.5">
                  <CalendarClock size={18} color={primary} />
                </View>
                <View className="flex-1 gap-0.5">
                  <Text size="sm" weight="semibold">
                    {dateLabel}
                  </Text>
                  <Text size="sm" muted>
                    {timeLabel}
                  </Text>
                </View>
              </View>
              {row.status === "cancelled" ? (
                <Text muted size="xs">
                  Cancelled
                  {row.cancellationReason ? `: ${row.cancellationReason}` : ""}
                </Text>
              ) : null}
              {showMicro ? (
                <Micro
                  floating={false}
                  tone={busy ? "info" : choice ? "warning" : "success"}
                >
                  <Micro.Summary
                    icon={
                      busy ? (
                        <Spinner size="sm" />
                      ) : choice ? (
                        <CloudOff size={16} color={warning} />
                      ) : (
                        <CheckCircle2 size={16} color={success} />
                      )
                    }
                    label={
                      busy
                        ? t("common.saving")
                        : choice
                          ? "Waiting for signal"
                          : t("advisories.reminderSaved")
                    }
                  />
                  <Micro.Content>
                    <Micro.Description>
                      {choice
                        ? `Waiting for signal to ${choice.enabled ? "turn on" : "cancel"} your reminder.`
                        : "We’ll alert you 1 hour before this scheduled interruption."}
                    </Micro.Description>
                    {choice ? (
                      <Micro.Actions>
                        <Micro.Action
                          variant="primary"
                          disabled={busy || !page?.canWrite}
                          onPress={() => void send(row)}
                        >
                          {t("common.retry")}
                        </Micro.Action>
                        <Micro.Action
                          variant="secondary"
                          disabled={busy}
                          onPress={() => void discard(row.id)}
                        >
                          {t("advisories.cancelReminderRequest")}
                        </Micro.Action>
                      </Micro.Actions>
                    ) : null}
                  </Micro.Content>
                </Micro>
              ) : null}
              {available &&
              page?.enabled &&
              (choice ||
                saved ||
                (state === "available" &&
                  page.eligibleOccurrenceIds.includes(row.id))) ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy || !page.canWrite}
                  onPress={() => void send(row)}
                >
                  {busy
                    ? t("common.saving")
                    : choice
                      ? t("common.retry")
                      : saved
                        ? t("advisories.cancelReminder")
                        : t("advisories.remindOneHour")}
                </Button>
              ) : (
                <Text muted size="xs">
                  {!available || page?.enabled === false
                    ? t("advisories.reminderUnavailable")
                    : reason}
                </Text>
              )}
            </View>
          </View>
        );
      })}
      {(page && !page.canWrite) || error || notice ? (
        <View className="gap-1.5 px-4 pb-3.5">
          {page && !page.canWrite ? (
            <Text muted size="xs">
              {t("advisories.reminderPaused")}
            </Text>
          ) : null}
          {error ? (
            <Text accessibilityRole="alert" size="xs" className="text-destructive">
              {error}
            </Text>
          ) : null}
          {notice ? (
            <Text accessibilityLiveRegion="polite" size="xs">
              {notice}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
