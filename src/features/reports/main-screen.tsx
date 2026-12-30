import { NoTicketsYetSpot } from "@/components/brand-icons";
import { DataNotice, DataState } from "@/components/data-state";
import { appScrollableBottomPadding } from "@/components/floating-app-bar";
import { MainPageHeader } from "@/components/main-page-header";
import { NotificationButton } from "@/components/notification-button";
import { Badge } from "@/components/panelui/badge";
import { Button } from "@/components/panelui/button";
import { EmptyState } from "@/components/panelui/empty-state";
import { Separator } from "@/components/panelui/separator";
import { Skeleton } from "@/components/panelui/skeleton";
import { Tabs } from "@/components/panelui/tabs";
import { Text } from "@/components/panelui/text";
import { PreviewLabel } from "@/components/preview-label";
import { SearchField } from "@/components/search-field";
import { useReportQueue } from "@/context/report-queue-context";
import { useVisualPreview } from "@/context/visual-preview-context";
import {
  fixtureReportAccounts,
  fixtureReports,
} from "@/features/main-fixtures";
import { useAppColors } from "@/hooks/use-app-colors";
import { useLocale } from "@/i18n/locale-context";
import { useAuthSession } from "@/hooks/use-auth-session";
import { useConsumerAccount } from "@/hooks/use-consumer-account";
import { useMainPageScroll } from "@/hooks/use-main-page-scroll";
import { useManualRefresh } from "@/hooks/use-manual-refresh";
import { useScopedRead } from "@/hooks/use-scoped-read";
import {
  subscribeReportRevalidationRequested,
  subscribeReportStatusChanged,
} from "@/services/report-sync-events";
import {
  fetchComplaintMeta,
  fetchComplaintReportPage,
} from "@/services/reports";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useIsFocused } from "expo-router/react-navigation";
import {
  Bell,
  ChevronRight,
  CloudOff,
  Plus,
  SlidersHorizontal,
  X,
} from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { GuideStep } from "@/context/app-guide-context";
import { FlatList, Pressable, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  compareFixtureReports,
  defaultBrowseFilters,
  parseMultiFilter,
  removeMultiFilterValue,
  validDateRange,
  filterBrowseReports,
  reportPeriodLabels,
  type BrowseFilters,
} from "./browse-filter";
import type { Report } from "./data";
import {
  filterReportTab,
  getReportTabCounts,
  groupReportsByRecency,
  type ReportRecencySection,
  type ReportTab,
} from "./main-filter";
import {
  ReportFiltersSheet,
  reportSortLabels,
  type ReportFilterView,
} from "./report-filters-sheet";
import { ReportGroupRow } from "./report-group-row";
import { SafetyTipCarousel } from "./safety-tip-carousel";
import { consumerTicketStatusLabel } from "./status";

const PREVIEW_LIMIT = 5;

export default function ReportsScreen() {
  const { locale, t } = useLocale();
  const { width, fontScale } = useWindowDimensions();
  const scrollTabs = fontScale > 1.15;
  const compactTabs = width < 360 && !scrollTabs;
  const focused = useIsFocused();
  const router = useRouter();
  const insets = useSafeAreaInsets(),
    { session } = useAuthSession(),
    { accountContext } = useConsumerAccount(),
    { fixtures } = useVisualPreview(),
    { pendingCount } = useReportQueue();
  const params = useLocalSearchParams<{
    period?: string;
    start?: string;
    end?: string;
  }>();
  const routePeriod =
    typeof params.period === "string" &&
    Object.keys(reportPeriodLabels).includes(params.period)
      ? params.period
      : "all";
  const start = typeof params.start === "string" ? params.start : "";
  const end = typeof params.end === "string" ? params.end : "";
  const [applied, setApplied] = useState({
    ...defaultBrowseFilters,
    sort: "updated" as BrowseFilters["sort"],
    period: routePeriod,
    start,
    end,
  });
  const period = applied.period;
  useEffect(() => {
    // Legacy period links still update the overview when returning to its mounted route.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setApplied((f) => ({ ...f, period: routePeriod, start, end }));
  }, [routePeriod, start, end]);
  const [draft, setDraft] = useState(defaultBrowseFilters);
  const [query, setQuery] = useState(""),
    [search, setSearch] = useState("");
  const [tab, setTab] = useState<ReportTab>("all");
  const [filters, setFilters] = useState(false),
    [filterView, setFilterView] = useState<ReportFilterView>("filters");
  const [primary, buttonForeground] = useAppColors([
    "primary",
    "primary-foreground",
  ]);
  const userId = session?.user.id;
  const refreshConsumerId = fixtures
    ? "fixture"
    : (accountContext?.identityUserId ?? userId ?? null);
  const accounts = fixtures
    ? fixtureReportAccounts
    : (accountContext?.accounts ?? []);
  const selectedAccounts = parseMultiFilter(applied.account);
  const serviceAccountId =
    selectedAccounts.length === 1 ? selectedAccounts[0] : undefined;
  const scope =
    !fixtures && userId
      ? JSON.stringify([
          userId,
          accountContext?.identityUserId,
          accountContext?.accessRevision,
          applied.account,
          search,
          applied.sort,
        ])
      : null;
  const options = {
    userId,
    identityUserId: accountContext?.identityUserId,
    accessRevision: accountContext?.accessRevision,
    serviceAccountId,
    query: search,
    sort: applied.sort,
    limit: 25,
  };
  const reports = useScopedRead(scope, (force) =>
    fetchComplaintReportPage({ ...options, force, revalidate: force }),
  );
  const { refresh, refreshing } = useManualRefresh(
    "reports",
    refreshConsumerId,
    () => (fixtures ? undefined : reports.reload(true)),
    !fixtures && reports.busy,
  );
  const scrollRef = useMainPageScroll<FlatList<ReportRecencySection>>(reports.reload);
  const headerHeight = useRef(0);
  const reloadReports = reports.reload;
  useEffect(() => {
    if (!userId || fixtures) return;
    const reload = (principal: string) => {
      if (principal === userId) void reloadReports(true);
    };
    const first = subscribeReportRevalidationRequested(reload);
    const second = subscribeReportStatusChanged((event) =>
      reload(event.userId),
    );
    return () => {
      first();
      second();
    };
  }, [userId, fixtures, reloadReports]);
  const meta = useScopedRead(
    !fixtures && userId
      ? JSON.stringify([
          "report-types",
          userId,
          accountContext?.identityUserId,
          accountContext?.accessRevision,
        ])
      : null,
    (force) => fetchComplaintMeta({ force }),
  );
  const { refresh: refreshTypes } = useManualRefresh(
    "reports",
    refreshConsumerId,
    () => (fixtures ? undefined : meta.reload(true)),
    !fixtures && (reports.busy || meta.busy),
  );
  const loaded = fixtures
    ? fixtureReports
        .filter((r) =>
          (r.title + r.ticketNumber + r.displayAddress)
            .toLowerCase()
            .includes(search.toLowerCase()),
        )
        .sort((a, b) => compareFixtureReports(a, b, applied.sort))
    : (reports.data?.reports ?? []);
  const hasData = fixtures || !!reports.data;
  const filteredView =
    !!search ||
    tab !== "all" ||
    applied.account !== "all" ||
    applied.type !== "all" ||
    applied.status !== "all" ||
    period !== "all" ||
    loaded.length > 0 ||
    !!reports.data?.nextCursor;
  const periodRows = filterBrowseReports(loaded, {
    ...applied,
    account: fixtures || selectedAccounts.length > 1 ? applied.account : "all",
    period,
    start: applied.start,
    end: applied.end,
  });
  const counts = getReportTabCounts(periodRows),
    rows = filterReportTab(periodRows, tab);
  const isBrowsingFiltered =
    !!search ||
    tab !== "all" ||
    applied.account !== "all" ||
    applied.type !== "all" ||
    applied.status !== "all" ||
    period !== "all" ||
    applied.sort !== "updated";
  const previewRows = isBrowsingFiltered ? rows : rows.slice(0, PREVIEW_LIMIT);
  const hasMorePreview =
    !isBrowsingFiltered && (rows.length > PREVIEW_LIMIT || !!reports.data?.nextCursor);
  const sections = groupReportsByRecency(previewRows, applied.sort);
  const unreadCount = periodRows.filter(
    (r) => !!r.unreadNotificationIds?.length,
  ).length;
  const types = [
    ...new Map([
      ...loaded
        .filter((r) => r.typeId)
        .map(
          (r) =>
            [
              r.typeId,
              { id: r.typeId, title: r.typeTitle || r.title },
            ] as const,
        ),
      ...(meta.data?.types ?? []).map((item) => [item.id, item] as const),
    ]).values(),
  ];
  const activeChips: { key: keyof BrowseFilters; value?: string; label: string }[] = [];
  if (applied.period !== "all") {
    activeChips.push({
      key: "period",
      label:
        applied.period === "custom" &&
        validDateRange(applied.start, applied.end)
          ? applied.start + " – " + applied.end
          : reportPeriodLabels[applied.period],
    });
  }
  for (const id of parseMultiFilter(applied.account)) {
    const a = accounts.find((acc) => acc.id === id);
    activeChips.push({
      key: "account",
      value: id,
      label: a ? a.registeredName : "Linked account",
    });
  }
  for (const id of parseMultiFilter(applied.status)) {
    activeChips.push({
      key: "status",
      value: id,
      label:
        id === "pending"
          ? "Status update pending"
          : consumerTicketStatusLabel(id),
    });
  }
  for (const id of parseMultiFilter(applied.type)) {
    activeChips.push({
      key: "type",
      value: id,
      label:
        types.find((item) => item.id === id)?.title ||
        t("report.typeLabel"),
    });
  }
  if (applied.sort !== "updated") {
    activeChips.push({ key: "sort", label: reportSortLabels[applied.sort] });
  }

  const clearChip = (key: keyof BrowseFilters, value?: string) => {
    setApplied((f) => ({
      ...f,
      [key]: value
        ? removeMultiFilterValue(f[key], value)
        : key === "sort"
          ? "updated"
          : defaultBrowseFilters[key],
      ...(key === "period" ? { start: "", end: "" } : {}),
    }));
  };

  const showPrimaryBanner =
    (session || fixtures) && (pendingCount > 0 || unreadCount > 0);
  const bannerLabel =
    pendingCount > 0
      ? pendingCount === 1
        ? "1 report waiting to send"
        : `${pendingCount} reports waiting to send`
      : unreadCount === 1
        ? "1 unread update from ALECO"
        : `${unreadCount} unread updates from ALECO`;
  const bannerSub =
    pendingCount > 0
      ? "Tap to review or retry saved reports"
      : `${counts.open} open · ${counts.resolved} resolved`;

  const header = (
    <View className="gap-3">
      <PreviewLabel />
      <MainPageHeader
        title={t("tabs.reports")}
        action={
          <View className="flex-row items-center gap-2">
            <GuideStep
              chapter="reports"
              target="create"
              onActivate={() =>
                scrollRef.current?.scrollToOffset({ offset: 0, animated: false })
              }
            >
              <Button
                variant="primary"
                size="icon"
                className="rounded-full"
                style={{ width: 44, height: 44 }}
                accessibilityLabel={t("report.newTitle")}
                onPress={() => router.push("/reports/new")}
              >
                <Plus size={20} color={buttonForeground} />
              </Button>
            </GuideStep>
            <NotificationButton />
          </View>
        }
      />

      {showPrimaryBanner ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${bannerLabel}. ${bannerSub}`}
          onPress={() =>
            router.push(pendingCount > 0 ? "/reports/queue" : "/notifications")
          }
          className="flex-row items-center gap-3 rounded-lg px-4 py-3"
          style={{ backgroundColor: primary }}
        >
          <View
            className="h-9 w-9 items-center justify-center rounded-full"
            style={{ backgroundColor: "rgba(0,0,0,0.12)" }}
          >
            {pendingCount > 0 ? (
              <CloudOff size={18} color={buttonForeground} />
            ) : (
              <Bell size={18} color={buttonForeground} />
            )}
          </View>
          <View className="flex-1 gap-0.5 min-w-0">
            <Text
              size="sm"
              weight="semibold"
              className="leading-5"
              style={{ color: buttonForeground }}
            >
              {bannerLabel}
            </Text>
            <Text
              size="xs"
              className="leading-4"
              style={{ color: buttonForeground, opacity: 0.85 }}
            >
              {bannerSub}
            </Text>
          </View>
          <ChevronRight size={18} color={buttonForeground} />
        </Pressable>
      ) : !hasData && reports.busy && (session || fixtures) ? (
        <Skeleton
          animated={focused}
          label="Loading report summary"
          style={{ width: 160, height: 20 }}
        />
      ) : null}

      <SafetyTipCarousel onPressTip={() => router.push("/reports/new")} />

      <View className="flex-row items-center gap-2">
        <GuideStep
          chapter="reports"
          target="search"
          className="flex-1"
          onActivate={() =>
            scrollRef.current?.scrollToOffset({ offset: 0, animated: false })
          }
        >
          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder={
              locale === "en" ? "Search reports" : t("common.search")
            }
          />
        </GuideStep>
        <GuideStep
          chapter="reports"
          target="filters"
          onActivate={() =>
            scrollRef.current?.scrollToOffset({ offset: 0, animated: false })
          }
        >
          <View>
            <Button
              variant="outline"
              size="icon"
              className="bg-card rounded-lg"
              style={{ width: 48, height: 48 }}
              accessibilityLabel={
                activeChips.length
                  ? `Report filters, ${activeChips.length} active`
                  : "Report filters"
              }
              onPress={() => {
                setDraft(applied);
                setFilterView("filters");
                setFilters(true);
              }}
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
                  right: -4,
                  top: -4,
                  height: 18,
                  minWidth: 18,
                }}
              />
            ) : null}
          </View>
        </GuideStep>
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

      {query !== search ? (
        <Button
          variant="ghost"
          size="sm"
          disabled={reports.busy}
          onPress={() => setSearch(query.trim())}
        >
          Search reports
        </Button>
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
          {(["all", "open", "resolved"] as const).map((value) => (
            <Tabs.Trigger
              key={value}
              value={value}
              className={
                compactTabs
                  ? "min-h-10 py-1 px-1"
                  : "min-h-10 py-1 px-3"
              }
            >
              {value === "all"
                ? t("common.all")
                : value === "open"
                  ? t("report.open")
                  : t("report.resolved")}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
      </Tabs>

      {hasData &&
      (reports.data?.isStale ||
        (reports.error && reports.errorSource !== "more")) ? (
        <DataNotice
          title={
            reports.error
              ? "Could not refresh reports"
              : "Showing saved reports"
          }
          description="Your loaded reports are still available. Connect and refresh to confirm current statuses."
          actionLabel={
            locale === "en" ? "Refresh reports" : t("common.refresh")
          }
          busy={reports.busy}
          onAction={refresh}
        />
      ) : null}
    </View>
  );

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <FlatList
        className="flex-1"
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        data={sections}
        keyExtractor={(section) => section.key}
        renderItem={({ item: section, index: sectionIndex }) => (
          <View className="gap-2">
            <View className="flex-row items-center justify-between px-0.5">
              <Text size="xs" weight="medium" muted>
                {section.title}
              </Text>
              {sectionIndex === 0 ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({
                      pathname: "/reports/list",
                      params: { ...applied, query: search },
                    })
                  }
                >
                  <Text className="text-primary" size="xs" weight="semibold">
                    {t("common.viewAll")}
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <GuideStep
              chapter="reports"
              target={sectionIndex === 0 ? "list" : ""}
              onActivate={() =>
                scrollRef.current?.scrollToOffset({
                  offset: headerHeight.current,
                  animated: false,
                })
              }
            >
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
                      sort={applied.sort}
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
            </GuideStep>
          </View>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: appScrollableBottomPadding(insets.bottom),
        }}
        ListHeaderComponent={
          <View
            className="pb-3"
            onLayout={(event) => {
              headerHeight.current = event.nativeEvent.layout.height;
            }}
          >
            {header}
          </View>
        }
        ListEmptyComponent={
          <GuideStep
            chapter="reports"
            target="list"
            onActivate={() =>
              scrollRef.current?.scrollToOffset({
                offset: headerHeight.current,
                animated: false,
              })
            }
          >
            {!session && !fixtures ? (
              <DataState
                title="Sign in to see your reports"
                description="Reports belong to your signed-in account."
                actionLabel={t("auth.signInTitle")}
                onAction={() =>
                  router.push({
                    pathname: "/sign-in",
                    params: { returnTo: "/reports" },
                  })
                }
              />
            ) : !hasData && reports.busy ? (
              <DataState loading title="Loading your reports" />
            ) : !hasData && reports.error ? (
              <DataState
                title="Your reports couldn’t load"
                description="Reconnect and try again. This does not mean you have no reports."
                actionLabel={t("common.retry")}
                onAction={refresh}
              />
            ) : (
              <EmptyState
                size="sm"
                className="flex-none"
                style={{ minHeight: 300 }}
                accessibilityLiveRegion="polite"
              >
                <EmptyState.Header>
                  <NoTicketsYetSpot size={88} />
                  <EmptyState.Title
                    accessibilityRole="header"
                    className="text-lg leading-7"
                  >
                    {filteredView
                      ? "No matching reports"
                      : t("report.emptyTitle")}
                  </EmptyState.Title>
                  <EmptyState.Description>
                    {reports.data?.nextCursor
                      ? "There may be matches in later pages. Load more reports to keep searching."
                      : filteredView
                        ? "Try another search or reset the account, period and status filters."
                        : locale === "en"
                          ? "Report a power or service issue anytime and follow its progress here."
                          : t("report.emptyBody")}
                  </EmptyState.Description>
                </EmptyState.Header>
                <EmptyState.Content>
                  <Button
                    variant="outline"
                    fullWidth
                    onPress={() => {
                      if (filteredView) {
                        setApplied(defaultBrowseFilters);
                        setQuery("");
                        setSearch("");
                        setTab("all");
                        router.replace("/reports");
                      } else router.push("/reports/new");
                    }}
                  >
                    {filteredView
                      ? locale === "en"
                        ? "Reset filters"
                        : t("common.reset")
                      : locale === "en"
                        ? "Create a report"
                        : t("report.newTitle")}
                  </Button>
                </EmptyState.Content>
              </EmptyState>
            )}
          </GuideStep>
        }
        refreshing={refreshing}
        onRefresh={refresh}
        ListFooterComponent={
          <View className="pt-3 gap-3">
            {reports.error && reports.errorSource === "more" ? (
              <DataNotice
                title="More reports couldn’t load"
                description="The reports above are still available. Retry without losing your place."
              />
            ) : null}
            {hasMorePreview ? (
              <Button
                variant="outline"
                onPress={() =>
                  router.push({
                    pathname: "/reports/list",
                    params: { ...applied, query: search },
                  })
                }
              >
                {locale === "en" ? "View all reports" : t("common.viewAll")}
              </Button>
            ) : reports.data?.nextCursor && !reports.data.isStale ? (
              <Button
                variant="outline"
                loading={reports.busy}
                onPress={() =>
                  void reports.append(
                    () =>
                      fetchComplaintReportPage({
                        ...options,
                        cursor: reports.data!.nextCursor,
                      }),
                    (before, next) => ({
                      ...next,
                      reports: [
                        ...new Map(
                          [...before.reports, ...next.reports].map((r) => [
                            r.id,
                            r,
                          ]),
                        ).values(),
                      ],
                    }),
                  )
                }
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
        open={filters}
        onOpenChange={setFilters}
        view={filterView}
        onViewChange={setFilterView}
        draft={draft}
        onDraftChange={setDraft}
        defaultSort="updated"
        accounts={accounts}
        types={types}
        typesLoading={meta.busy}
        typesError={meta.error}
        onRetryTypes={refreshTypes}
        onApply={() => {
          setApplied(draft);
          setTab("all");
          setFilters(false);
        }}
      />
    </View>
  );
}
