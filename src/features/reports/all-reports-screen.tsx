import { DataNotice, DataState } from "@/components/data-state";
import { Badge } from "@/components/panelui/badge";
import { Button } from "@/components/panelui/button";
import { Select } from "@/components/panelui/select";
import { Separator } from "@/components/panelui/separator";
import { Tabs } from "@/components/panelui/tabs";
import { Text } from "@/components/panelui/text";
import { SearchField } from "@/components/search-field";
import { useReportQueue } from "@/context/report-queue-context";
import { useVisualPreview } from "@/context/visual-preview-context";
import { useAppColors } from "@/hooks/use-app-colors";
import { useLocale } from "@/i18n/locale-context";
import { useAuthSession } from "@/hooks/use-auth-session";
import { useConsumerAccount } from "@/hooks/use-consumer-account";
import { useScopedRead } from "@/hooks/use-scoped-read";
import { useManualRefresh } from "@/hooks/use-manual-refresh";
import { isQueuedReportVisible } from "@/services/report-queue-access";
import {useSavedOutageAcknowledgements} from './saved-outage-acknowledgements';
import {
  subscribeReportRevalidationRequested,
  subscribeReportStatusChanged,
} from "@/services/report-sync-events";
import {
  fetchComplaintMeta,
  fetchComplaintReportPage,
} from "@/services/reports";
const ReportCardSeparator = () => <View style={{ height: 16 }} />;
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ChevronRight,
  CloudOff,
  FileText,
  Plus,
  SlidersHorizontal,
  X,
} from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { FlatList, Pressable, View, useWindowDimensions } from "react-native";
import {
  browseFixtureReports,
  compareFixtureReports,
  defaultBrowseFilters,
  filterBrowseReports,
  parseMultiFilter,
  removeMultiFilterValue,
  reportBrowseScope,
  reportPeriodLabels,
  validDateRange,
  type BrowseFilters,
} from "./browse-filter";
import { ReportPage } from "./components/report-page";
import type { Report } from "./data";
import {
  filterReportTab,
  groupReportsByMonth,
  type ReportMonthSection,
  type ReportTab,
} from "./main-filter";
import {
  ReportFiltersSheet,
  reportSortLabels,
  type ReportFilterView,
} from "./report-filters-sheet";
import { ReportGroupRow } from "./report-group-row";
import { CONSUMER_TICKET_STATUSES, consumerTicketStatusLabel } from "./status";

const fixtureAccounts = [
  { id: "fixture-home", registeredName: "Home", accountNumber: "10004821" },
  { id: "fixture-shop", registeredName: "Shop", accountNumber: "10006822" },
];
export default function AllReportsScreen() {
  const { locale, t } = useLocale();
  const { width, fontScale } = useWindowDimensions();
  const scrollTabs = fontScale > 1.15;
  const compactTabs = width < 360 && !scrollTabs;
  const router = useRouter();
  const params = useLocalSearchParams<{
    query?: string;
    account?: string;
    status?: string;
    type?: string;
    period?: string;
    sort?: string;
    start?: string;
    end?: string;
  }>();
  const { session } = useAuthSession();
  const { accountContext } = useConsumerAccount();
  const { fixtures } = useVisualPreview();
  const queue = useReportQueue();
  const [primary, buttonForeground] = useAppColors([
    "primary",
    "primary-foreground",
  ]);
  const [query, setQuery] = useState(params.query || "");
  const [search, setSearch] = useState(query);
  const initialAccountIds = parseMultiFilter(params.account);
  const validStatusSet = new Set<string>([...CONSUMER_TICKET_STATUSES, "pending"]);
  const initialStatusIds = parseMultiFilter(params.status).filter((s) =>
    validStatusSet.has(s),
  );
  const [filters, setFilters] = useState<BrowseFilters>({
    ...defaultBrowseFilters,
    account: initialAccountIds.length ? initialAccountIds.join(",") : "all",
    status: initialStatusIds.length ? initialStatusIds.join(",") : "all",
    type: params.type || "all",
    period:
      params.period && reportPeriodLabels[params.period] ? params.period : "all",
    start: params.start || "",
    end: params.end || "",
    sort:
      params.sort === "oldest" ||
      params.sort === "status" ||
      params.sort === "updated"
        ? params.sort
        : "newest",
  });
  const [draft, setDraft] = useState(filters);
  const [view, setView] = useState<ReportFilterView>("filters");
  const [sheet, setSheet] = useState(false);
  const [tab, setTab] = useState<ReportTab>("all");
  const [fixtureState, setFixtureState] = useState("loaded");
  const accounts = fixtures ? fixtureAccounts : accountContext?.accounts || [];
  const validAccountIds = parseMultiFilter(filters.account).filter((id) =>
    accounts.some((a) => a.id === id),
  );
  const account = validAccountIds.length ? validAccountIds.join(",") : "all";
  const effective = { ...filters, account };
  const scope =
    !fixtures && session
      ? reportBrowseScope(
          session.user.id,
          accountContext?.identityUserId,
          accountContext?.accessRevision,
          search,
          effective,
        )
      : null;
  const fixtureScope = JSON.stringify([search, effective]);
  const [fixturePage, setFixturePage] = useState({
    scope: fixtureScope,
    count: 3,
  });
  const options = {
    userId: session?.user.id,
    identityUserId: accountContext?.identityUserId,
    accessRevision: accountContext?.accessRevision,
    serviceAccountId:
      validAccountIds.length === 1 ? validAccountIds[0] : undefined,
    query: search,
    sort: filters.sort,
    limit: 25,
  };
  const refreshConsumerId = fixtures ? "fixture" : accountContext?.identityUserId ?? session?.user.id ?? null;
  const reports = useScopedRead(scope, (force) =>
    fetchComplaintReportPage({ ...options, force, revalidate: force }),
  );
  const { refresh, refreshing } = useManualRefresh(
    "reports", refreshConsumerId,
    () => {
      if (fixtures) {
        setFixtureState("loaded");
        setFixturePage({ scope: fixtureScope, count: 3 });
      } else return reports.reload(true);
    },
    !fixtures && reports.busy,
  );
  const meta = useScopedRead(
    !fixtures && session
      ? JSON.stringify([
          session.user.id,
          accountContext?.identityUserId,
          accountContext?.accessRevision,
          "report-meta",
        ])
      : null,
    (force) => fetchComplaintMeta({ force }),
  );
  const { refresh: refreshTypes } = useManualRefresh(
    "reports", refreshConsumerId,
    () => fixtures ? undefined : meta.reload(true),
    !fixtures && (reports.busy || meta.busy),
  );
  const list = useRef<FlatList<ReportMonthSection>>(null);
  const reloadReports = reports.reload;
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 350);
    return () => clearTimeout(timer);
  }, [query]);
  useEffect(() => {
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }, [scope, fixtureScope, tab]);
  useEffect(() => {
    if (!session || fixtures) return;
    const reload = (userId: string) => {
      if (userId === session.user.id) void reloadReports(true);
    };
    const first = subscribeReportRevalidationRequested(reload);
    const second = subscribeReportStatusChanged((event) =>
      reload(event.userId),
    );
    return () => {
      first();
      second();
    };
  }, [session, fixtures, reloadReports]);
  const fixtureMatches = browseFixtureReports
    .filter((r) =>
      [r.ticketNumber, r.title, r.typeTitle, r.displayAddress]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
    )
    .sort((a, b) => compareFixtureReports(a, b, filters.sort));
  const fixtureCount =
    fixturePage.scope === fixtureScope ? fixturePage.count : 3;
  const loaded = fixtures
    ? ["loading", "error", "empty"].includes(fixtureState)
      ? []
      : fixtureMatches.slice(0, fixtureCount)
    : reports.data?.reports || [];
  const busy = fixtures ? fixtureState === "loading" : reports.busy;
  const error = fixtures
    ? fixtureState === "error"
      ? "Fixture: reports could not be loaded. Try again."
      : null
    : reports.error;
  const hasData = fixtures
    ? !["loading", "error"].includes(fixtureState)
    : !!reports.data;
  const stale = fixtures ? fixtureState === "offline" : reports.data?.isStale;
  // The endpoint owns single-account/query/sort; multi-account/status/type/date filter loaded pages.
  const filtered = filterBrowseReports(loaded, {
    ...effective,
    account: fixtures || validAccountIds.length > 1 ? account : "all",
  });
  const rows = filterReportTab(filtered, tab);
  const sections = groupReportsByMonth(rows, filters.sort);
  const hasMore = fixtures
    ? !["loading", "error", "empty"].includes(fixtureState) &&
      fixtureCount < fixtureMatches.length
    : !!reports.data?.nextCursor;
  const types = meta.data?.types.length
    ? meta.data.types
    : [
        ...new Map(
          (fixtures ? browseFixtureReports : loaded).map((r) => [
            r.typeId,
            { id: r.typeId, title: r.typeTitle },
          ]),
        ).values(),
      ];
  const queueScope = session
    ? {
        identityUserId: accountContext?.identityUserId ?? session.user.id,
        authorizedServiceAccountIds:
          accountContext?.authorizedServiceAccountIds ?? [session.user.id],
        accessRevision: accountContext?.accessRevision ?? 0,
      }
    : null;
  const outageWork=useSavedOutageAcknowledgements(!fixtures&&session&&queueScope?{...queueScope,principalId:session.user.id}:null);
  const savedCount = (fixtures
    ? 1
    : queue.items.filter(
        (item) =>
          queueScope &&
          isQueuedReportVisible(item, queueScope) &&
          item.status !== "submitted",
      ).length)+outageWork.items.filter(item=>item.status!=='sent').length;
  const activeChips: { key: keyof BrowseFilters; value?: string; label: string }[] = [];
  if (effective.period !== "all") {
    activeChips.push({
      key: "period",
      label:
        effective.period === "custom" &&
        validDateRange(effective.start, effective.end)
          ? effective.start + " – " + effective.end
          : reportPeriodLabels[effective.period] || effective.period,
    });
  }
  for (const id of validAccountIds) {
    const a = accounts.find((acc) => acc.id === id);
    activeChips.push({
      key: "account",
      value: id,
      label: a ? a.registeredName : "Linked account",
    });
  }
  for (const id of parseMultiFilter(filters.status)) {
    activeChips.push({
      key: "status",
      value: id,
      label:
        id === "pending"
          ? "Status update pending"
          : consumerTicketStatusLabel(id),
    });
  }
  for (const id of parseMultiFilter(filters.type)) {
    activeChips.push({
      key: "type",
      value: id,
      label:
        types.find((item) => item.id === id)?.title ||
        t("report.typeLabel"),
    });
  }
  if (filters.sort !== defaultBrowseFilters.sort) {
    activeChips.push({ key: "sort", label: reportSortLabels[filters.sort] });
  }

  function clearChip(key: keyof BrowseFilters, value?: string) {
    setFilters((f) => ({
      ...f,
      [key]: value
        ? removeMultiFilterValue(f[key], value)
        : defaultBrowseFilters[key],
      ...(key === "period" ? { start: "", end: "" } : {}),
    }));
  }
  function openFilters(nextView: ReportFilterView = "filters") {
    setDraft(effective);
    setView(nextView);
    setSheet(true);
  }
  async function more() {
    if (busy) return;
    if (fixtures) {
      setFixturePage({ scope: fixtureScope, count: fixtureCount + 3 });
      return;
    }
    if (!reports.data?.nextCursor) return;
    await reports.append(
      () =>
        fetchComplaintReportPage({
          ...options,
          cursor: reports.data!.nextCursor,
        }),
      (before, next) => ({
        ...next,
        reports: [
          ...new Map(
            [...before.reports, ...next.reports].map((r) => [r.id, r]),
          ).values(),
        ],
      }),
    );
  }
  const header = (
    <View className="gap-3 pb-3">
      {savedCount ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t("report.pendingTitle")}, ${savedCount} item${savedCount === 1 ? "" : "s"}`}
          onPress={() => router.push("/reports/queue")}
          className="flex-row items-center gap-3 rounded-lg px-4 py-3"
          style={{ backgroundColor: primary }}
        >
          <View
            className="h-9 w-9 items-center justify-center rounded-full"
            style={{ backgroundColor: "rgba(0,0,0,0.12)" }}
          >
            <CloudOff size={18} color={buttonForeground} />
          </View>
          <View className="flex-1 gap-0.5 min-w-0">
            <Text
              size="sm"
              weight="semibold"
              className="leading-5"
              style={{ color: buttonForeground }}
            >
              {t("report.pendingTitle")}
            </Text>
            <Text
              size="xs"
              className="leading-4"
              style={{ color: buttonForeground, opacity: 0.85 }}
            >
              {savedCount} item{savedCount === 1 ? "" : "s"} waiting to send
            </Text>
          </View>
          <ChevronRight size={18} color={buttonForeground} />
        </Pressable>
      ) : null}

      <View className="flex-row items-center gap-2">
        <View className="flex-1">
          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder={
              locale === "en"
                ? "Search reference, issue or location"
                : t("common.search")
            }
          />
        </View>
        <View className="pr-1 pt-1">
          <Button
            variant="outline"
            size="icon"
            className="bg-card rounded-lg"
            style={{ width: 48, height: 48 }}
            accessibilityLabel={
              activeChips.length
                ? `${t("common.filters")}, ${activeChips.length} active`
                : t("common.filters")
            }
            onPress={() => openFilters()}
          >
            <SlidersHorizontal size={18} color={primary} />
          </Button>
          {activeChips.length > 0 ? (
            <Badge
              pointerEvents="none"
              accessible={false}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              count={activeChips.length}
              size="sm"
              variant="default"
              labelClassName="leading-4 font-semibold"
              style={{
                position: "absolute",
                right: 0,
                top: 0,
                height: 18,
                minWidth: 18,
              }}
            />
          ) : null}
        </View>
      </View>

      {activeChips.length > 0 ? (
        <View className="flex-row flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <Pressable
              key={`${chip.key}:${chip.value ?? "single"}`}
              accessibilityRole="button"
              accessibilityLabel={`Remove filter ${chip.label}`}
              onPress={() => clearChip(chip.key, chip.value)}
              className="flex-row items-center gap-1 rounded-full bg-accent px-3 py-1"
            >
              <Text
                size="xs"
                weight="medium"
                className="leading-4 text-accent-foreground"
              >
                {chip.label}
              </Text>
              <X size={14} color={primary} />
            </Pressable>
          ))}
        </View>
      ) : null}

      <Tabs
        defaultValue="all"
        value={tab}
        onValueChange={(v) => setTab(v as ReportTab)}
        variant="pill"
        size="sm"
      >
        <Tabs.List
          scrollable={scrollTabs}
          className="gap-1 min-h-12 items-center"
        >
          {(["all", "open", "resolved"] as const).map((tabKey) => (
            <Tabs.Trigger
              key={tabKey}
              value={tabKey}
              className={
                compactTabs
                  ? "min-h-10 py-1 px-1"
                  : "min-h-10 py-1 px-3"
              }
            >
              {tabKey === "all"
                ? t("common.all")
                : tabKey === "open"
                  ? t("report.open")
                  : t("report.resolved")}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
      </Tabs>

      {search ? (
        <Text size="sm" weight="semibold">
          Reports matching “{search}”
        </Text>
      ) : null}

      {stale ? (
        <View className="rounded-lg bg-card p-3 gap-2">
          <Text weight="semibold" size="sm">
            Showing saved reports — updates may be delayed
          </Text>
          <Text muted size="sm">
            This saved view may be out of date. Connect and refresh to confirm
            current statuses.
          </Text>
          <Button
            variant="outline"
            size="sm"
            loading={busy}
            onPress={refresh}
          >
            {locale === "en" ? "Refresh reports" : t("common.refresh")}
          </Button>
        </View>
      ) : null}
      {hasData && error && reports.errorSource !== "more" ? (
        <DataNotice
          title="Could not refresh reports"
          description="Your loaded reports are still available. Connect and refresh for current statuses."
          actionLabel={
            locale === "en" ? "Refresh reports" : t("common.refresh")
          }
          busy={busy}
          onAction={refresh}
        />
      ) : null}
    </View>
  );
  const title = query ? (locale === "en" ? "Search reports" : t("common.search")) : t("report.allReports");
  return (
    <ReportPage
      title={title}
      scroll={false}
      headerAction={
        <View className="flex-row items-center gap-1">
          {fixtures ? (
            <Button
              variant="ghost"
              size="sm"
              accessibilityLabel="Choose fixture browse state"
              onPress={() => {
                setView("preview");
                setSheet(true);
              }}
            >
              Preview
            </Button>
          ) : null}
          <Button
            variant="primary"
            size="icon"
            className="rounded-full"
            style={{ width: 40, height: 40 }}
            accessibilityLabel={t("report.newTitle")}
            onPress={() => router.push("/reports/new")}
          >
            <Plus size={18} color={buttonForeground} />
          </Button>
        </View>
      }
    >
      <FlatList
        ref={list}
        data={sections}
        keyExtractor={(section) => section.key}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingTop: 6, paddingBottom: 24 }}
        ListHeaderComponent={header}
        ItemSeparatorComponent={ReportCardSeparator}
        renderItem={({ item: section }) => (
          <View className="gap-2">
            <Text muted size="xs" weight="medium" className="px-0.5">
              {section.title}
            </Text>
            <View className="overflow-hidden rounded-lg bg-card">
              {section.items.map((report: Report, rowIndex: number) => (
                <View key={report.id}>
                  {rowIndex > 0 ? (
                    <View className="px-4">
                      <Separator />
                    </View>
                  ) : null}
                  <ReportGroupRow
                    report={report}
                    sort={filters.sort}
                    onPress={() =>
                      router.push({
                        pathname: "/reports/[id]",
                        params: {
                          id: report.id,
                          ...(report.serviceAccountId
                            ? { serviceAccountId: report.serviceAccountId }
                            : {}),
                        },
                      })
                    }
                  />
                </View>
              ))}
            </View>
          </View>
        )}
        ListEmptyComponent={
          !hasData && busy ? (
            <DataState loading title="Loading your reports" />
          ) : !session && !fixtures ? (
            <DataState
              title="Sign in to see your reports"
              description="Reports belong to your signed-in account."
              actionLabel={t("auth.signInTitle")}
              onAction={() =>
                router.push({
                  pathname: "/sign-in",
                  params: { returnTo: "/reports/list" },
                })
              }
            />
          ) : !hasData && error ? (
            <DataState
              title="Your reports couldn’t load"
              description="Reconnect and retry. Your search and filters are kept in place."
              actionLabel={t("common.retry")}
              onAction={refresh}
            />
          ) : (
            <DataState
              icon={FileText}
              title="No matching reports"
              description={
                hasMore
                  ? "There may be matches in later pages. Load more reports or review your filters."
                  : "Try another reference, issue or location, or review your filters."
              }
              actionLabel="Review filters"
              onAction={openFilters}
            />
          )
        }
        refreshing={refreshing}
        onRefresh={refresh}
        ListFooterComponent={
          <View className="py-4 gap-2">
            {reports.error && reports.errorSource === "more" ? (
              <DataNotice
                title="More reports couldn’t load"
                description="The reports above are still available. Retry without losing your place."
              />
            ) : null}
            {hasMore && !stale ? (
              <Button
                variant="outline"
                loading={busy}
                onPress={() => void more()}
              >
                {reports.errorSource === "more"
                  ? "Retry more reports"
                  : locale === "en"
                    ? "Load more reports"
                    : t("common.loadMore")}
              </Button>
            ) : null}
          </View>
        }
      />
      <ReportFiltersSheet
        open={sheet}
        onOpenChange={setSheet}
        view={view}
        onViewChange={setView}
        draft={draft}
        onDraftChange={setDraft}
        defaultSort={defaultBrowseFilters.sort}
        accounts={accounts}
        types={types}
        typesLoading={meta.busy}
        typesError={meta.error}
        onRetryTypes={refreshTypes}
        onApply={() => {
          setFilters(draft);
          setTab("all");
          setSheet(false);
        }}
        previewContent={
          <>
            <Text muted size="sm">
              These states use memory only; no account, report or device queue
              is changed.
            </Text>
            <Select
              presentation="content"
              value={fixtureState}
              onValueChange={(value) => {
                setFixtureState(value);
                setSheet(false);
              }}
            >
              <Select.Item
                value="loaded"
                label="Loaded reports and pagination"
              />
              <Select.Item value="loading" label="Loading reports" />
              <Select.Item value="error" label="Loading failed with retry" />
              <Select.Item
                value="offline"
                label="Saved reports while offline"
              />
              <Select.Item value="empty" label="No matching reports" />
            </Select>
          </>
        }
      />
    </ReportPage>
  );
}
