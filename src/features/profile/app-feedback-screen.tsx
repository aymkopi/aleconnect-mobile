import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Platform, Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronRight, Phone, PlusCircle } from "lucide-react-native";
import Constants from "expo-constants";
import { createConsumerUpdateId } from "@/features/reports/consumer-updates-contract";
import { useAuthSession } from "@/hooks/use-auth-session";
import { useConsumerAccount } from "@/hooks/use-consumer-account";
import { useAppColors } from "@/hooks/use-app-colors";
import { useLocale } from "@/i18n/locale-context";
import { ReportPage } from "@/features/reports/components/report-page";
import { Button } from "@/components/panelui/button";
import { ContentSkeleton } from "@/components/content-skeleton";
import { Input } from "@/components/panelui/input";
import { Micro } from "@/components/panelui/micro";
import { RadioGroup } from "@/components/panelui/radio-group";
import { Separator } from "@/components/panelui/separator";
import { Spinner } from "@/components/panelui/spinner";
import { Text } from "@/components/panelui/text";
import { ApiRequestError } from "@/services/api";
import {
  readAppFeedbackDraft,
  saveAppFeedbackDraft,
  sendAppFeedback,
} from "@/services/feedback";
import { formatManilaDateTime } from "@/utils/manila-time";
import {
  APP_FEEDBACK_MAX_LENGTH,
  appFeedbackTextError,
  type AppFeedbackDraft,
  type AppFeedbackScope,
} from "./app-feedback-contract";

const appVersion = String(
  Constants.expoConfig?.extra?.releaseVersion ??
    Constants.expoConfig?.version ??
    "unknown",
);
const platform =
  Platform.OS === "android" ? "android" : Platform.OS === "ios" ? "ios" : "web";

function emptyDraft(scope: AppFeedbackScope): AppFeedbackDraft {
  return {
    ...scope,
    version: 1,
    clientMutationId: createConsumerUpdateId(),
    category: "suggestion",
    text: "",
    appVersion,
    platform,
    status: "draft",
    receipt: null,
  };
}

export function AppFeedbackScreen() {
  const router = useRouter();
  const { session, isLoading: authLoading } = useAuthSession();
  const { t } = useLocale();
  const [primary] = useAppColors(["primary"]);
  const {
    accountContext,
    isLoading: accountLoading,
    refreshConsumerAccount,
  } = useConsumerAccount();
  const principalId = session?.user.id;
  const identityUserId = accountContext?.identityUserId;
  const scope = useMemo(
    () =>
      principalId && identityUserId ? { principalId, identityUserId } : null,
    [principalId, identityUserId],
  );
  const ownerKey = scope ? JSON.stringify(scope) : null;
  const latest = useRef(ownerKey);
  const mounted = useRef(true);
  useLayoutEffect(() => {
    latest.current = ownerKey;
  }, [ownerKey]);

  const [draft, setDraft] = useState<AppFeedbackDraft | null>(null);
  const draftRef = useRef<AppFeedbackDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [retry, setRetry] = useState(0);

  const put = useCallback((next: AppFeedbackDraft | null) => {
    draftRef.current = next;
    setDraft(next);
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Clear the previous owner's rendered draft before reading private storage.
    put(null);
    setLoadError("");
    setError("");
    setLoading(true);
    setAttempted(false);
    setBusy(false);
    if (!scope) {
      setLoading(false);
      return;
    }
    readAppFeedbackDraft(scope)
      .then((saved) => {
        if (active) put(saved ?? emptyDraft(scope));
      })
      .catch((failure) => {
        if (active)
          setLoadError(
            failure instanceof Error
              ? failure.message
              : "Saved feedback could not load. Its local copy is kept.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [scope, retry, put]);

  const current = () => mounted.current && latest.current === ownerKey;
  const canWrite = accountContext?.capabilities.appFeedback === true;

  function update(patch: Partial<Pick<AppFeedbackDraft, "category" | "text">>) {
    const previous = draftRef.current;
    if (!scope || !previous || previous.status !== "draft" || busy || !canWrite)
      return;
    const next = { ...previous, ...patch };
    put(next);
    setError("");
    void saveAppFeedbackDraft(scope, next).catch(() => {
      if (current())
        setError(
          "Your changes could not be saved on this device. Keep this page open and try again.",
        );
    });
  }

  async function send() {
    const previous = draftRef.current;
    if (
      !scope ||
      !accountContext ||
      !previous ||
      busy ||
      previous.status === "received" ||
      (previous.status === "draft" && !canWrite)
    )
      return;
    setAttempted(true);
    const invalid = appFeedbackTextError(previous.text);
    if (invalid) {
      setError(invalid);
      return;
    }
    const pending: AppFeedbackDraft = {
      ...previous,
      status: "pending",
      receipt: null,
    };
    put(pending);
    setBusy(true);
    setError("");
    try {
      const received = await sendAppFeedback(
        {
          ...scope,
          serviceAccountId: accountContext.defaultServiceAccountId,
          accessRevision: accountContext.accessRevision,
        },
        pending,
      );
      if (current()) put(received);
    } catch (failure) {
      if (failure instanceof ApiRequestError && failure.status === 400) {
        const editable: AppFeedbackDraft = { ...pending, status: "draft" };
        try {
          await saveAppFeedbackDraft(scope, editable);
          if (current()) put(editable);
        } catch {
          /* The original pending copy remains recoverable. */
        }
      }
      if (current())
        setError(
          `${failure instanceof Error ? failure.message : "Feedback could not be sent."} Your saved copy is kept.`,
        );
    } finally {
      if (current()) setBusy(false);
    }
  }

  async function leave() {
    try {
      if (scope && draftRef.current?.status === "draft" && !busy)
        await saveAppFeedbackDraft(scope, draftRef.current);
      if (router.canGoBack()) router.back();
      else router.replace("/profile/help");
    } catch {
      setError(
        "The draft could not be saved. Keep this page open and try again.",
      );
    }
  }

  async function another() {
    if (!scope) return;
    const next = emptyDraft(scope);
    try {
      await saveAppFeedbackDraft(scope, next);
      if (current()) {
        put(next);
        setAttempted(false);
        setError("");
      }
    } catch {
      if (current())
        setError("A new draft could not be saved. Your receipt is kept.");
    }
  }

  const owned = Boolean(
    scope &&
      draft &&
      draft.principalId === scope.principalId &&
      draft.identityUserId === scope.identityUserId,
  );
  const footer =
    owned && draft ? (
      draft.status === "received" ? (
        <Button fullWidth onPress={() => void another()}>
          Send more feedback
        </Button>
      ) : (
        <Button
          fullWidth
          loading={busy}
          disabled={busy || (draft.status === "draft" && !canWrite)}
          onPress={() => void send()}
        >
          {draft.status === "pending"
            ? "Retry saved feedback"
            : "Send app feedback"}
        </Button>
      )
    ) : undefined;

  return (
    <ReportPage
      title={t("profile.feedbackTitle")}
      onBack={() => void leave()}
      footer={footer}
    >
      {authLoading || accountLoading || loading ? (
        <ContentSkeleton layout="form" count={1} label="Loading saved feedback" />
      ) : !session ? (
        <View className="gap-3">
          <Text size="sm">Sign in to send app feedback.</Text>
          <Button onPress={() => router.push("/sign-in")}>
            {t("account.signIn")}
          </Button>
        </View>
      ) : !accountContext ? (
        <View className="gap-3">
          <Text accessibilityRole="alert" size="sm">
            Your account context could not load.
          </Text>
          <Button
            variant="outline"
            onPress={() => void refreshConsumerAccount()}
          >
            Retry account access
          </Button>
        </View>
      ) : loadError ? (
        <View className="gap-3">
          <Text accessibilityRole="alert" size="sm" className="text-destructive">
            {loadError}
          </Text>
          <Button variant="outline" onPress={() => setRetry((value) => value + 1)}>
            Retry saved feedback
          </Button>
        </View>
      ) : owned && draft ? (
        <View className="gap-5">
          <Text size="sm" muted className="leading-5">
            Share suggestions or problems using ALEConnect. For an electricity
            concern, create a report or contact ALECO.
          </Text>

          {draft.status === "received" && draft.receipt ? (
            <View className="rounded-lg bg-success-soft p-4 gap-1.5">
              <Text size="sm" weight="semibold">
                Feedback received
              </Text>
              <Text size="sm">
                Your message was received for app review on{" "}
                {formatManilaDateTime(draft.receipt.acceptedAt)}.
              </Text>
              <Text size="xs" muted>
                This does not create an electricity service report.
              </Text>
            </View>
          ) : (
            <View className="gap-4">
              {!canWrite ? (
                <Text size="xs" muted>
                  New app feedback is temporarily unavailable. Your saved copy
                  remains available.
                </Text>
              ) : null}
              {draft.status === "pending" ? (
                <Micro floating={false} tone={busy ? "info" : "warning"}>
                  <Micro.Summary
                    icon={busy ? <Spinner size="sm" /> : undefined}
                    label={
                      busy ? "Sending feedback…" : "Saved on this device"
                    }
                  />
                  <Micro.Content>
                    <Micro.Description>
                      Delivery is not confirmed yet. Retry uses your original
                      submission.
                    </Micro.Description>
                  </Micro.Content>
                </Micro>
              ) : null}
              <View className="gap-2">
                <Text size="xs" weight="medium" muted className="px-0.5">
                  Feedback type
                </Text>
                <RadioGroup
                  className="gap-0 overflow-hidden rounded-lg bg-card"
                  value={draft.category}
                  onValueChange={(value) => {
                    if (value === "bug" || value === "suggestion")
                      update({ category: value });
                  }}
                  disabled={busy || draft.status !== "draft" || !canWrite}
                >
                  <RadioGroup.Item
                    className="self-stretch px-4 py-3"
                    value="bug"
                    label="App problem"
                    description="Something in the app is not working"
                  />
                  <View className="px-4">
                    <Separator />
                  </View>
                  <RadioGroup.Item
                    className="self-stretch px-4 py-3"
                    value="suggestion"
                    label="Suggestion"
                    description="An idea to improve the app"
                  />
                </RadioGroup>
              </View>
              <View className="gap-1.5">
                <Input
                  label="Your feedback"
                  value={draft.text}
                  onChangeText={(text) => update({ text })}
                  multiline
                  numberOfLines={6}
                  maxLength={APP_FEEDBACK_MAX_LENGTH}
                  disabled={busy || draft.status !== "draft" || !canWrite}
                  errorMessage={
                    attempted
                      ? (appFeedbackTextError(draft.text) ?? undefined)
                      : undefined
                  }
                />
                <Text size="xs" muted className="px-0.5">
                  {[...draft.text.trim()].length}/{APP_FEEDBACK_MAX_LENGTH} characters. Only your
                  category, message, app version, and platform are attached.
                </Text>
              </View>
            </View>
          )}

          <View className="gap-2">
            <Text size="xs" weight="medium" muted className="px-0.5">
              Need electricity help?
            </Text>
            <View className="overflow-hidden rounded-lg bg-card">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Report an electricity concern"
                onPress={() => router.push("/reports/new")}
                className="flex-row items-center gap-3 px-4 py-3.5"
                style={{ minHeight: 54 }}
              >
                <PlusCircle size={18} color={primary} />
                <Text size="sm" weight="medium" className="flex-1">
                  Report an electricity concern
                </Text>
                <ChevronRight size={16} color={primary} />
              </Pressable>
              <View className="px-4">
                <Separator />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="View ALECO hotlines"
                onPress={() => router.push("/hotlines")}
                className="flex-row items-center gap-3 px-4 py-3.5"
                style={{ minHeight: 54 }}
              >
                <Phone size={18} color={primary} />
                <Text size="sm" weight="medium" className="flex-1">
                  View ALECO hotlines
                </Text>
                <ChevronRight size={16} color={primary} />
              </Pressable>
            </View>
          </View>
        </View>
      ) : null}
      {error ? (
        <Text accessibilityRole="alert" className="text-destructive" size="sm">
          {error}
        </Text>
      ) : null}
    </ReportPage>
  );
}
