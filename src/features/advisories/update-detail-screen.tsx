import { useEffect, useMemo, useState } from "react";
import { Linking, Pressable, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  CalendarClock,
  ChevronRight,
  ExternalLink,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react-native";
import { ReportPage } from "@/features/reports/components/report-page";
import { Text } from "@/components/panelui/text";
import { Card } from "@/components/panelui/card";
import { Badge } from "@/components/panelui/badge";
import { Button } from "@/components/panelui/button";
import { BottomSheet } from "@/components/panelui/bottom-sheet";
import { Field } from "@/components/panelui/field";
import { Separator } from "@/components/panelui/separator";
import { DataState, DataNotice } from "@/components/data-state";
import { EmptyState } from "@/components/panelui/empty-state";
import { toast } from "@/components/panelui/toast";
import { SearchField } from "@/components/search-field";
import { useAuthSession } from "@/hooks/use-auth-session";
import { useConsumerAccount } from "@/hooks/use-consumer-account";
import { useScopedRead } from "@/hooks/use-scoped-read";
import { useManualRefresh } from "@/hooks/use-manual-refresh";
import { useAppColors } from "@/hooks/use-app-colors";
import { useGuestAccess } from "@/context/guest-access-context";
import { useVisualPreview } from "@/context/visual-preview-context";
import { fetchActiveAdvisory } from "@/services/advisories";
import {
  fetchPublicUpdates,
  fetchGuestPublicPost,
  type MobilePublicUpdate,
} from "@/services/public-updates";
import {
  formatManilaDateTime,
  formatManilaAdvisoryInterruptionRange,
  MANILA_LOCALE,
  MANILA_TIME_ZONE,
} from "@/utils/manila-time";
import {
  updateTopicLabel,
  advisoryTypeLabel,
  advisorySchedule,
  findPublicPost,
  readUpdate,
  safePublicUrl,
} from "./presentation";
import { useLocale } from "@/i18n/locale-context";
import { detailFixture } from "./detail-fixtures";
import { PublicUpdatePhotos } from "./public-update-photos";
import { AdvisoryReminderSection } from "./advisory-reminder-section";

function formatOccurrenceRange(
  date: string,
  startTime: string | null,
  endDate?: string | null,
  endTime?: string | null,
  timeTbaLabel = "Time to be announced",
) {
  const iso = startTime
    ? `${date}T${startTime}:00+08:00`
    : `${date}T00:00:00+08:00`;
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) {
    return `${date}${startTime ? ` · ${startTime}` : ` · ${timeTbaLabel}`}${endTime ? ` – ${endTime}` : ""}`;
  }
  const day = new Intl.DateTimeFormat(MANILA_LOCALE, {
    timeZone: MANILA_TIME_ZONE,
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
  if (!startTime) return `${day} · ${timeTbaLabel}`;
  const timeFmt = new Intl.DateTimeFormat(MANILA_LOCALE, {
    timeZone: MANILA_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const startLabel = timeFmt.format(parsed);
  if (!endTime) return `${day} · ${startLabel}`;
  const endDateStr = endDate ?? date;
  const endMs = Date.parse(`${endDateStr}T${endTime}:00+08:00`);
  if (!Number.isFinite(endMs)) return `${day} · ${startLabel} – ${endTime}`;
  const endLabel = timeFmt.format(endMs);
  if (endDateStr === date) return `${day} · ${startLabel} – ${endLabel}`;
  const endDay = new Intl.DateTimeFormat(MANILA_LOCALE, {
    timeZone: MANILA_TIME_ZONE,
    month: "short",
    day: "numeric",
  }).format(endMs);
  return `${day}, ${startLabel} – ${endDay}, ${endLabel}`;
}

export default function AdvisoryDetailScreen() {
  return <UpdateDetailScreen kind="advisory" />;
}
export function PostDetailScreen() {
  return <UpdateDetailScreen kind="facebook_post" />;
}

function UpdateDetailScreen({ kind }: { kind: MobilePublicUpdate["kind"] }) {
  const { t } = useLocale();
  const params = useLocalSearchParams<{ id?: string; preview?: string }>();
  const router = useRouter();
  const id = typeof params.id === "string" ? params.id : "";
  const preview =
    typeof params.preview === "string" ? params.preview : undefined;
  const { session, isLoading } = useAuthSession();
  const { accountContext, selectedServiceAccountId } = useConsumerAccount();
  const { publicFixtures: fixtures } = useVisualPreview();
  const { guest, requestSignIn } = useGuestAccess();
  const reminderScope = useMemo(
    () =>
      session && accountContext && selectedServiceAccountId
        ? {
            principalId: session.user.id,
            identityUserId: accountContext.identityUserId,
            accessRevision: accountContext.accessRevision,
            serviceAccountId: selectedServiceAccountId,
          }
        : null,
    [session, accountContext, selectedServiceAccountId],
  );
  const [areas, setAreas] = useState(fixtures && preview === "areas");
  const [query, setQuery] = useState("");
  const [primary] = useAppColors(["primary"]);
  const options = {
    userId: session?.user.id ?? "guest",
    publicOnly: !session,
    identityUserId: accountContext?.identityUserId,
    accessRevision: accountContext?.accessRevision,
  };
  const scope =
    !fixtures && !isLoading
      ? JSON.stringify([
          session ? "private" : "public",
          options.userId,
          options.identityUserId,
          options.accessRevision,
          kind,
          id,
        ])
      : null;
  const read = useScopedRead(scope, async (force) => {
    let isStale = false;
    const result = await readUpdate<MobilePublicUpdate>(async () => {
      if (!id) return null;
      if (kind === "advisory")
        return {
          kind: "advisory",
          ...(await fetchActiveAdvisory(id, options)),
        };
      if (!session) return await fetchGuestPublicPost(id);
      // shortcut: no authenticated post-detail endpoint exists; read the scoped feed until its cursor is exhausted.
      return findPublicPost(id, async (cursor) => {
        const page = await fetchPublicUpdates({
          ...options,
          limit: 20,
          cursor,
          force: force || !cursor,
        });
        isStale ||= !!page.isStale;
        return page;
      });
    });
    return { ...result, isStale };
  });
  const fixtureItem = fixtures ? detailFixture(id, preview) : null;
  const item = fixtures
    ? fixtureItem?.kind === kind
      ? fixtureItem
      : null
    : read.data?.item;
  const signIn = !fixtures && !!read.data?.signIn;
  useEffect(() => {
    if (guest && signIn) requestSignIn("/advisories", "advisory");
  }, [guest, signIn, requestSignIn]);
  const busy = fixtures
    ? preview === "loading"
    : isLoading || (read.busy && !read.data);
  const error =
    fixtures && preview === "error"
      ? "Unable to load this update. Check your connection and try again."
      : read.error;
  const unavailable = fixtures ? !item && !error : !!read.data?.unavailable;
  const back = () =>
    router.canGoBack() ? router.back() : router.replace("/advisories");
  const { refresh: retry, refreshing } = useManualRefresh(
    "advisories",
    fixtures
      ? "fixture"
      : (accountContext?.identityUserId ?? session?.user.id ?? "guest"),
    () =>
      fixtures ? router.setParams({ preview: undefined }) : read.reload(true),
    !fixtures && read.busy,
  );
  const advisory = item?.kind === "advisory" ? item : null;
  const schedule = advisory ? advisorySchedule(advisory) : null;
  const post = item?.kind === "facebook_post" ? item : null;
  const title =
    advisory?.title || post?.message.split(/[.!?\n]/)[0] || "ALECO update";
  const pageTitle = kind === "advisory" ? "Advisory" : t("home.fromAleco");
  const body = advisory?.content ?? post?.message ?? "";
  const showScheduleSection = Boolean(
    advisory &&
      (advisory.occurrences?.length ||
        schedule ||
        ["scheduled_outage", "unscheduled_outage", "maintenance"].includes(
          advisory.type ?? "",
        )),
  );
  const hasPostLink = Boolean(post?.permalink && safePublicUrl(post.permalink));

  return (
    <ReportPage
      title={pageTitle}
      onBack={back}
      refreshing={refreshing}
      onRefresh={retry}
    >
      {busy ? (
        <DataState
          loading
          loadingLayout="detail"
          title={t("home.loadingUpdates")}
        />
      ) : signIn ? (
        <EmptyState variant="card">
          <EmptyState.Title>Sign in to see your updates</EmptyState.Title>
          <EmptyState.Description>
            Advisories are matched to the service accounts you can access.
          </EmptyState.Description>
          <EmptyState.Content>
            <Button onPress={() => requestSignIn("/advisories", "advisory")}>
              {t("auth.welcomeSignIn")}
            </Button>
            <Button variant="outline" onPress={back}>
              {t("advisories.backToList")}
            </Button>
          </EmptyState.Content>
        </EmptyState>
      ) : unavailable ? (
        <EmptyState variant="card">
          <EmptyState.Title>{t("advisories.unavailableTitle")}</EmptyState.Title>
          <EmptyState.Description>
            {t("advisories.unavailableBody")}
          </EmptyState.Description>
          <EmptyState.Content>
            <Button onPress={() => router.replace("/advisories")}>
              {t("advisories.backToList")}
            </Button>
          </EmptyState.Content>
        </EmptyState>
      ) : (
        <>
          {error ? (
            item ? (
              <DataNotice
                title="Could not refresh this update"
                description="The last update loaded for this account remains visible. Refresh to check for changes."
                actionLabel={t("common.refresh")}
                busy={read.busy}
                onAction={retry}
              />
            ) : (
              <DataState
                title={t("home.updatesFailed")}
                description={t("home.updatesFailedBody")}
                actionLabel={t("common.retry")}
                onAction={retry}
              />
            )
          ) : null}
          {item ? (
            <>
              {read.data?.isStale || (fixtures && preview === "offline") ? (
                <Text muted size="sm" accessibilityRole="alert">
                  {kind === "advisory"
                    ? t("advisories.savedAdvisory")
                    : t("advisories.savedNotice")}
                </Text>
              ) : null}

              {post?.photos.length ? (
                <PublicUpdatePhotos
                  photos={post.photos}
                  fixtures={fixtures}
                  hero
                />
              ) : null}

              {advisory ? (
                <View className="gap-2">
                  <View className="flex-row flex-wrap items-center gap-2">
                    {!(
                      advisory.type === "unscheduled_outage" &&
                      /^unscheduled\s+(outage|interruption)/i.test(title)
                    ) &&
                    !(
                      advisory.type === "scheduled_outage" &&
                      /^scheduled\s+(outage|interruption)/i.test(title)
                    ) ? (
                      <Badge
                        variant={
                          advisory.type === "restoration"
                            ? "success"
                            : "secondary"
                        }
                        className="rounded-full px-2.5 py-0.5"
                        labelClassName="text-xs font-medium leading-4"
                      >
                        {advisory.type === "general" && advisory.topic
                          ? updateTopicLabel(advisory.topic)
                          : advisoryTypeLabel(advisory.type)}
                      </Badge>
                    ) : null}
                    {["high", "critical"].includes(advisory.severity) ? (
                      <Badge
                        variant="destructive"
                        className="rounded-full px-2.5 py-0.5"
                        labelClassName="text-xs font-medium leading-4"
                      >
                        {t("advisories.important")}
                      </Badge>
                    ) : null}
                  </View>
                  <Text
                    size="2xl"
                    weight="bold"
                    accessibilityRole="header"
                    className="leading-8"
                  >
                    {title}
                  </Text>
                  <Text muted size="xs">
                    {[
                      advisory.controlNumber || null,
                      `${t("advisories.published")} ${formatManilaDateTime(advisory.publishedAt)}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                </View>
              ) : (
                <View className="gap-2">
                  <Badge
                    variant="info"
                    className="self-start rounded-full px-2.5 py-0.5"
                    labelClassName="text-xs font-medium leading-4"
                  >
                    {updateTopicLabel(item.topic)}
                  </Badge>
                  <Text
                    size="2xl"
                    weight="bold"
                    accessibilityRole="header"
                    className="leading-8"
                  >
                    {title}
                  </Text>
                  <Text muted size="xs">
                    {[
                      post?.pageName || "ALECO",
                      formatManilaDateTime(item.publishedAt),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                </View>
              )}

              {showScheduleSection && advisory ? (
                <View className="gap-2">
                  <Text size="base" weight="semibold" className="leading-snug">
                    {schedule?.label === "Restored at"
                      ? schedule.label
                      : t("advisories.officialSchedule")}
                  </Text>
                  <View className="overflow-hidden rounded-lg bg-card">
                    {reminderScope && advisory.occurrences?.length ? (
                      <AdvisoryReminderSection
                        key={`${advisory.id}:${reminderScope.identityUserId}:${reminderScope.serviceAccountId}:${reminderScope.accessRevision}`}
                        advisoryId={advisory.id}
                        occurrences={advisory.occurrences}
                        scope={reminderScope}
                        available={
                          accountContext?.capabilities.advisoryReminders === true
                        }
                      />
                    ) : advisory.occurrences?.length ? (
                      advisory.occurrences.map((row, index) => (
                        <View key={row.id}>
                          {index > 0 ? (
                            <View className="px-4">
                              <Separator />
                            </View>
                          ) : null}
                          <View className="flex-row items-center gap-3 px-4 py-3.5">
                            <CalendarClock size={18} color={primary} />
                            <Text size="sm" weight="medium" className="flex-1">
                              {formatOccurrenceRange(
                                row.date,
                                row.startTime,
                                row.endDate,
                                row.endTime,
                                t("advisories.timeTba"),
                              )}
                              {row.status === "cancelled" ? " · Cancelled" : ""}
                            </Text>
                          </View>
                        </View>
                      ))
                    ) : schedule ? (
                      <View className="gap-1.5 px-4 py-3.5">
                        <View className="flex-row items-center gap-3">
                          <CalendarClock size={18} color={primary} />
                          <Text size="sm" weight="medium" className="flex-1">
                            {schedule.label === "Restored at"
                              ? formatManilaDateTime(schedule.start!)
                              : (formatManilaAdvisoryInterruptionRange(
                                  schedule.start,
                                  schedule.end,
                                ) ?? t("advisories.noSchedule"))}
                          </Text>
                        </View>
                        {schedule.label === "Interruption schedule" &&
                        !schedule.end ? (
                          <Text muted size="xs" className="pl-7">
                            {t("advisories.noEstimate")}
                          </Text>
                        ) : null}
                      </View>
                    ) : (
                      <View className="px-4 py-3.5">
                        <Text size="sm" muted>
                          {t("advisories.noSchedule")}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              ) : null}

              <View className="gap-2">
                <Text size="base" weight="semibold" className="leading-snug">
                  {advisory
                    ? t("advisories.messageFromAleco")
                    : "Details"}
                </Text>
                <View className="rounded-lg bg-card p-4 gap-3">
                  {body.trim() ? (
                    body
                      .split(/\n\s*\n/)
                      .filter(Boolean)
                      .map((paragraph, index) => (
                        <Text
                          key={index}
                          size="base"
                          className="leading-6"
                          selectable
                        >
                          {paragraph}
                        </Text>
                      ))
                  ) : (
                    <Text muted size="sm">
                      No additional message was included in this update.
                    </Text>
                  )}
                </View>
              </View>

              {advisory?.photos?.length ? (
                <View className="gap-2">
                  <Text size="base" weight="semibold" className="leading-snug">
                    Photos from ALECO
                  </Text>
                  <PublicUpdatePhotos
                    photos={advisory.photos}
                    fixtures={fixtures}
                  />
                </View>
              ) : null}

              <View className="overflow-hidden rounded-lg bg-card">
                {advisory?.audience ? (
                  <>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="View affected audience"
                      onPress={() => {
                        setQuery("");
                        setAreas(true);
                      }}
                      className="flex-row items-center gap-3 px-4 py-3.5"
                      style={{ minHeight: 54 }}
                    >
                      <MapPin size={18} color={primary} />
                      <View className="flex-1 gap-0.5 min-w-0">
                        <Text size="xs" muted>
                          {t("advisories.affectedAreas")}
                        </Text>
                        <Text weight="semibold" size="sm">
                          {advisory.audience}
                        </Text>
                        <Text muted size="xs">
                          {t("advisories.checkAffected")}
                        </Text>
                      </View>
                      <ChevronRight size={16} color={primary} />
                    </Pressable>
                    <View className="px-4">
                      <Separator />
                    </View>
                  </>
                ) : null}
                {hasPostLink ? (
                  <>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Open original post"
                      onPress={() =>
                        void Linking.openURL(post!.permalink!).catch(() =>
                          toast.show({
                            variant: "destructive",
                            label:
                              "Could not open the original post. Please try again.",
                          }),
                        )
                      }
                      className="flex-row items-center gap-3 px-4 py-3.5"
                      style={{ minHeight: 54 }}
                    >
                      <ExternalLink size={18} color={primary} />
                      <View className="flex-1 gap-0.5 min-w-0">
                        <Text size="sm" weight="medium">
                          Open original post
                        </Text>
                        <Text size="xs" muted>
                          View on Facebook
                        </Text>
                      </View>
                      <ChevronRight size={16} color={primary} />
                    </Pressable>
                    <View className="px-4">
                      <Separator />
                    </View>
                  </>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t("auth.contactAleco")}
                  onPress={() => router.push("/hotlines")}
                  className="flex-row items-center gap-3 px-4 py-3.5"
                  style={{ minHeight: 54 }}
                >
                  <Phone size={18} color={primary} />
                  <View className="flex-1 gap-0.5 min-w-0">
                    <Text size="sm" weight="medium">
                      {t("auth.contactAleco")}
                    </Text>
                    <Text size="xs" muted>
                      Emergency and service hotlines
                    </Text>
                  </View>
                  <ChevronRight size={16} color={primary} />
                </Pressable>
              </View>

              {advisory &&
              [
                "scheduled_outage",
                "unscheduled_outage",
                "maintenance",
                "weather_advisory",
                "restoration",
              ].includes(advisory.type ?? "") ? (
                <View className="rounded-lg bg-info-soft p-4 gap-3">
                  <View className="flex-row gap-2.5 items-center">
                    <ShieldCheck size={18} color={primary} />
                    <Text weight="semibold" size="sm">
                      {advisory.type === "restoration"
                        ? "Still without power?"
                        : "Keep your household safe"}
                    </Text>
                  </View>
                  <Text size="sm" className="leading-5">
                    {advisory.type === "restoration"
                      ? "Report an issue if your service is still affected. This helps ALECO check your specific concern."
                      : "Stay away from damaged lines and electrical equipment. Contact ALECO for service concerns; use emergency services for immediate danger."}
                  </Text>
                  {advisory.type === "restoration" ||
                  advisory.type === "unscheduled_outage" ? (
                    <Button
                      size="sm"
                      onPress={() => router.push("/reports/new")}
                    >
                      Report an issue
                    </Button>
                  ) : null}
                </View>
              ) : null}

              <Button
                variant="ghost"
                onPress={() => router.replace("/advisories")}
              >
                {t("common.viewAll")}
              </Button>
            </>
          ) : null}
        </>
      )}
      <BottomSheet
        open={areas && !!advisory && !signIn && !busy && !unavailable}
        onOpenChange={setAreas}
      >
        <BottomSheet.Content>
          <BottomSheet.Header
            title="Affected audience"
            description="As published by ALECO"
          />
          <BottomSheet.Body contentContainerStyle={{ gap: 12 }}>
            {advisory?.audience ? (
              <Card className="rounded-lg p-3 gap-1 shadow-none">
                <Text muted size="xs">
                  Covers
                </Text>
                <Text weight="semibold" size="sm">
                  {advisory.audience}
                </Text>
              </Card>
            ) : null}
            <Field>
              <Field.Label>Check if a name appears above</Field.Label>
              <SearchField
                value={query}
                onChangeText={setQuery}
                placeholder="Search the published audience"
              />
              <Field.Description>
                Matches words in the summary above. Broad areas like a whole
                city include all barangays inside them.
              </Field.Description>
            </Field>
            {query.trim() ? (
              advisory?.audience
                ?.toLocaleLowerCase()
                .includes(query.trim().toLocaleLowerCase()) ? (
                <Text size="sm" className="text-primary">
                  “{query.trim()}” is mentioned in this notice.
                </Text>
              ) : (
                <Text muted size="sm">
                  Not listed by name above. Check if your barangay falls under “
                  {advisory?.audience}” or contact ALECO.
                </Text>
              )
            ) : (
              <Text muted size="xs">
                Service availability is confirmed by ALECO.
              </Text>
            )}
          </BottomSheet.Body>
          <BottomSheet.Footer>
            <Button fullWidth onPress={() => setAreas(false)}>
              {t("advisories.backToList")}
            </Button>
          </BottomSheet.Footer>
        </BottomSheet.Content>
      </BottomSheet>
    </ReportPage>
  );
}
