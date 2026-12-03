import { ContentSkeleton } from "@/components/content-skeleton";
import { DataNotice, DataState } from "@/components/data-state";
import { appScrollableBottomPadding } from "@/components/floating-app-bar";
import { MainPageHeader } from "@/components/main-page-header";
import { Badge } from "@/components/panelui/badge";
import { BottomSheet } from "@/components/panelui/bottom-sheet";
import { Button } from "@/components/panelui/button";
import { Kpi } from "@/components/panelui/kpi";
import { Calendar } from "@/components/panelui/calendar";
import { RadioGroup } from "@/components/panelui/radio-group";
import { Label } from "@/components/panelui/label";
import { Select } from "@/components/panelui/select";
import { Skeleton } from "@/components/panelui/skeleton";
import { Tabs } from "@/components/panelui/tabs";
import { Text } from "@/components/panelui/text";
import { PreviewLabel } from "@/components/preview-label";
import { SearchField } from "@/components/search-field";
import { SoftRadial } from "@/components/soft-radial";
import { useVisualPreview } from "@/context/visual-preview-context";
import {
  fixtureReportAccounts,
  fixtureReports,
} from "@/features/main-fixtures";
import { useAppColors } from "@/hooks/use-app-colors";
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
  ArrowDownUp,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  CreditCard,
  FileText,
  Plus,
  SlidersHorizontal,
  Tag,
} from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { GuideStep } from "@/context/app-guide-context";
import { FlatList, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  compareFixtureReports,
  defaultBrowseFilters,
  dateRangeWithinBounds,
  manilaDateKey,
  reportPickerDate,
  reportPickerDateKey,
  validDateRange,
  filterBrowseReports,
  reportPeriodLabels,
  type BrowseFilters,
} from "./browse-filter";
import {
  filterReportTab,
  getReportTabCounts,
  type ReportTab,
} from "./main-filter";
import { ReportCard } from "./report-card";
import { CONSUMER_TICKET_STATUSES, consumerTicketStatusLabel } from "./status";

const sortLabels = {
  newest: "Newest first",
  oldest: "Oldest first",
  updated: "Recently updated",
  status: "Status",
};
const filterTitles = {
  filters: "Filter reports",
  period: "Reporting period",
  dates: "Custom date range",
  account: "Service account",
  status: "Report status",
  type: "Report type",
  sort: "Sort by",
};
type FilterView = keyof typeof filterTitles;
export default function ReportsScreen() {
  const { width, fontScale } = useWindowDimensions();
  const scrollTabs = fontScale > 1.15;
  const compactTabs = width < 360 && !scrollTabs;
  const focused = useIsFocused();
  const router = useRouter();
  const insets = useSafeAreaInsets(),
    { session } = useAuthSession(),
    { accountContext } = useConsumerAccount(),
    { fixtures } = useVisualPreview();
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
  const [applied, setApplied] = useState({ ...defaultBrowseFilters, period: routePeriod, start, end });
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
    [filterView, setFilterView] = useState<FilterView>("filters");
  const [primary, buttonForeground, muted, feature] = useAppColors([
    "primary",
    "primary-foreground",
    "muted-foreground",
    "feature",
  ]);
  const userId = session?.user.id;
  const refreshConsumerId = fixtures ? "fixture" : accountContext?.identityUserId ?? userId ?? null;
  const accounts = fixtures
    ? fixtureReportAccounts
    : (accountContext?.accounts ?? []);
  const serviceAccountId =
    applied.account === "all" ? undefined : applied.account;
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
    "reports", refreshConsumerId,
    () => fixtures ? undefined : reports.reload(true),
    !fixtures && reports.busy,
  );
  const scrollRef = useMainPageScroll<FlatList>(reports.reload);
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
    "reports", refreshConsumerId,
    () => fixtures ? undefined : meta.reload(true),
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
  const today = manilaDateKey(new Date());
  const dateBounds = { start: "2026-01-01", end: today };
  const rangeValid = dateRangeWithinBounds(draft.start, draft.end, dateBounds);
  const filteredView =
    !!search ||
    tab !== "all" ||
    applied.account !== "all" ||
    applied.type !== "all" ||
    applied.status !== "all" ||
    loaded.length > 0 ||
    !!reports.data?.nextCursor;
  const periodRows = filterBrowseReports(loaded, {
    ...applied,
    account: fixtures ? applied.account : "all",
    period,
    start: applied.start,
    end: applied.end,
  });
  const counts = getReportTabCounts(periodRows),
    rows = filterReportTab(periodRows, tab);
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
      ...(meta.data?.types ?? []).map((t) => [t.id, t] as const),
    ]).values(),
  ];
  const values = {
    period: draft.period === "custom" && validDateRange(draft.start, draft.end) ? draft.start + " – " + draft.end : reportPeriodLabels[draft.period],
    account:
      draft.account === "all"
        ? "All linked accounts"
        : (() => {
            const a = accounts.find((a) => a.id === draft.account);
            return a
              ? a.registeredName
              : "Linked account";
          })(),
    status:
      draft.status === "all"
        ? "All statuses"
        : consumerTicketStatusLabel(draft.status),
    type:
      draft.type === "all"
        ? "All report types"
        : types.find((t) => t.id === draft.type)?.title || "Report type",
    sort: sortLabels[draft.sort],
  };
  const header = (
    <View className="gap-3">
      <PreviewLabel />
      <MainPageHeader
        title="Reports"
        action={
          <GuideStep chapter="reports" target="create" onActivate={() => scrollRef.current?.scrollToOffset({ offset: 0, animated: false })}>
          <Button
            size="sm"
            startContent={<Plus size={18} color={buttonForeground} />}
            onPress={() => router.push("/reports/new")}
          >
            New report
          </Button>
          </GuideStep>
        }
      />
      <View
        className="rounded-xl overflow-hidden p-3 gap-1"
        style={{ backgroundColor: feature }}
      >
        <SoftRadial />
        <Kpi.Group separated={false}>
          {[
            { label: "Reports made", value: counts.all },
            { label: "Resolved", value: counts.resolved },
            { label: "Still open", value: counts.open },
          ].map(({ label, value }) => (
            <Kpi key={label} surface={false}>
              <Kpi.Stat className="items-center">
                {!hasData && reports.busy ? (
                  <Skeleton
                    animated={focused}
                    label={"Loading " + label.toLowerCase() + " count"}
                    style={{ width: 54, height: 34 }}
                  />
                ) : (
                  <Kpi.Value className="text-white text-[28px] leading-[34px]">
                    {hasData ? value : "—"}
                  </Kpi.Value>
                )}
                  <Kpi.Title className="text-white/90 text-xs">
                    {label}
                  </Kpi.Title>
              </Kpi.Stat>
            </Kpi>
          ))}
        </Kpi.Group>
        <Text size="xs" className="text-white/80">
          Counts show loaded reports for your filters.
        </Text>
      </View>
      <View className="flex-row items-center gap-3">
        <GuideStep chapter="reports" target="search" className="flex-1" onActivate={() => scrollRef.current?.scrollToOffset({ offset: 0, animated: false })}>
          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder="Search reports"
          />
        </GuideStep>
        <GuideStep chapter="reports" target="filters" onActivate={() => scrollRef.current?.scrollToOffset({ offset: 0, animated: false })}>
        <Button
          variant="outline"
          className="bg-card rounded-xl min-h-12"
          accessibilityLabel="Report filters"
          startContent={<SlidersHorizontal size={18} color={primary} />}
          onPress={() => {
            setDraft(applied);
            setFilterView("filters");
            setFilters(true);
          }}
        >
          Filters
        </Button>
        </GuideStep>
      </View>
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
        <Tabs.List scrollable={scrollTabs} className="gap-1 min-h-12 items-center">
          {(["all", "open", "resolved"] as const).map((value) => (
            <Tabs.Trigger
              key={value}
              value={value}
              className={compactTabs ? "min-h-8 py-1 px-0.5 gap-1" : "min-h-8 py-1 px-2 gap-1"}
              badge={
                <Badge
                  variant="secondary"
                  size="xs"
                  count={hasData ? counts[value] : undefined}
                  accessibilityLabel={
                    hasData
                      ? `${counts[value]} reports`
                      : "Report count unavailable"
                  }
                  className="self-center h-5 min-w-5 items-center justify-center px-1 py-0"
                  labelClassName="text-[10px] leading-[14px]"
                >
                  {hasData ? null : "—"}
                </Badge>
              }
            >
              {value === "all" ? "All" : value === "open" ? "Open" : "Resolved"}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
      </Tabs>
      <View className="flex-row justify-between items-center">
        <Text weight="semibold" style={{ fontSize: 16, lineHeight: 22 }}>
          Your reports
        </Text>
        <Button
          variant="ghost"
          size="sm"
          onPress={() =>
            router.push({
              pathname: "/reports/list",
              params: { ...applied, query: search },
            })
          }
        >
          <Text className="text-primary" size="xs" weight="semibold">
            View all
          </Text>
        </Button>
      </View>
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
          actionLabel="Refresh reports"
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
        data={rows}
        keyExtractor={(r) => r.id}
        renderItem={({ item, index }) => (
          <GuideStep chapter="reports" target={index === 0 ? "list" : ""} onActivate={() => scrollRef.current?.scrollToOffset({ offset: headerHeight.current, animated: false })}>
          <ReportCard
            report={item}
            onPress={() =>
              router.push({
                pathname: "/reports/[id]",
                params: {
                  id: item.id,
                  ...(item.serviceAccountId
                    ? { serviceAccountId: item.serviceAccountId }
                    : {}),
                },
              })
            }
          />
          </GuideStep>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: appScrollableBottomPadding(insets.bottom),
          // Rows have one 12px separator; headers keep their own spacing.
        }}
        ListHeaderComponent={<View className="pb-2" onLayout={(event) => { headerHeight.current = event.nativeEvent.layout.height; }}>{header}</View>}
        ListEmptyComponent={
          <GuideStep chapter="reports" target="list" onActivate={() => scrollRef.current?.scrollToOffset({ offset: headerHeight.current, animated: false })}>
          {
          !session && !fixtures ? (
            <DataState
              title="Sign in to see your reports"
              description="Reports belong to your signed-in account."
              actionLabel="Sign in"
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
              actionLabel="Try again"
              onAction={refresh}
            />
          ) : (
            <DataState
              icon={FileText}
              title={filteredView ? "No matching reports" : "No reports yet"}
              description={
                reports.data?.nextCursor
                  ? "There may be matches in later pages. Load more reports to keep searching."
                  : filteredView
                    ? "Try another search or reset the account, period and status filters."
                    : "Report an issue with your service and follow its progress here."
              }
              actionLabel={filteredView ? "Reset filters" : "Create a report"}
              onAction={() => {
                if (filteredView) {
                  setApplied(defaultBrowseFilters);
                  setQuery("");
                  setSearch("");
                  setTab("all");
                  router.replace("/reports");
                } else router.push("/reports/new");
              }}
            />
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
            {reports.data?.nextCursor && !reports.data.isStale ? (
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
                  : "Load more reports"}
              </Button>
            ) : null}
          </View>
        }
      />

      <BottomSheet open={filters} onOpenChange={setFilters}>
        <BottomSheet.Content
          className="px-4"
          size="auto"
          onBack={
            filterView === "filters"
              ? undefined
              : () => setFilterView(filterView === "dates" ? "period" : "filters")
          }
        >
          <BottomSheet.Header>
            <View className="flex-row items-center gap-2">
              {filterView !== "filters" ? (
                <Button
                  variant="ghost"
                  size="icon"
                  accessibilityLabel="Back to report filters"
                  onPress={() => setFilterView(filterView === "dates" ? "period" : "filters")}
                >
                  <ChevronLeft size={20} color={primary} />
                </Button>
              ) : null}
              <Text weight="semibold" size="lg" accessibilityRole="header">
                {filterTitles[filterView]}
              </Text>
            </View>
          </BottomSheet.Header>
          <BottomSheet.Body
            className="gap-3"
            showsVerticalScrollIndicator={false}
          >
            {filterView === "filters" ? (
              <>
                {(["period", "account", "status", "type", "sort"] as const).map((key) => {
                  const Icon = {
                    period: CalendarDays,
                    account: CreditCard,
                    status: Check,
                    type: Tag,
                    sort: ArrowDownUp,
                  }[key];
                  return (
                    <View key={key} className="gap-1">
                      <Label>{filterTitles[key]}</Label>
                      <Button
                        variant="outline"
                        className="justify-between rounded-xl min-h-12"
                        labelClassName="flex-1 text-left"
                        accessibilityRole="combobox"
                        accessibilityLabel={filterTitles[key]}
                        accessibilityValue={{ text: values[key] }}
                        startContent={<Icon size={18} color={muted} />}
                        endContent={<ChevronDown size={18} color={muted} />}
                        onPress={() => setFilterView(key)}
                      >
                        {values[key]}
                      </Button>
                    </View>
                  );
                })}
              </>
            ) : filterView === "period" ? (
              <RadioGroup variant="card" value={draft.period} accessibilityLabel="Reporting period"
                onValueChange={(value) => {
                  if (value === "custom") {
                    setDraft(d => ({ ...d, period: value, start: d.start || today, end: d.end || today }));
                    setFilterView("dates");
                  } else {
                    setDraft(d => ({ ...d, period: value, start: "", end: "" }));
                    setFilterView("filters");
                  }
                }}>
                {Object.entries(reportPeriodLabels).map(([value, label]) => <RadioGroup.Item key={value} value={value} label={label} />)}
                {draft.period === "custom" ? <Button variant="secondary" onPress={() => setFilterView("dates")}>Change dates</Button> : null}
              </RadioGroup>
            ) : filterView === "dates" ? (
              <>
                <Text size="sm" weight="medium" accessibilityLiveRegion="polite">Selected: {draft.start || "Start date"} – {draft.end || "End date"}</Text>
                <Calendar mode="range" bordered={false} locale="en-PH" captionLayout="dropdown"
                  defaultMonth={reportPickerDate(today)} selectOutsideDays weekStartsOn="auto"
                  minDate={reportPickerDate(dateBounds.start)} maxDate={reportPickerDate(today)}
                  selected={validDateRange(draft.start, draft.start) ? { from: reportPickerDate(draft.start), ...(validDateRange(draft.end, draft.end) ? { to: reportPickerDate(draft.end) } : {}) } : undefined}
                  onSelect={range => setDraft(d => ({ ...d, period: "custom", start: range ? reportPickerDateKey(range.from) : "", end: range?.to ? reportPickerDateKey(range.to) : "" }))} />
                <Text size="xs" muted>January 1, 2026 through today. Filters use the report’s submission date.</Text>
                {!rangeValid ? <Text size="xs" className="text-destructive">Select a start date, then an end date.</Text> : null}
              </>
            ) : (
              <Select
                presentation="content"
                searchable={filterView === "account" || filterView === "type"}
                value={draft[filterView]}
                onValueChange={(value) => {
                  setDraft(
                    (d) => ({ ...d, [filterView]: value }) as BrowseFilters,
                  );
                  setFilterView("filters");
                }}
              >
                {filterView === "account" ? (
                  <>
                    <Select.Item value="all" label="All linked accounts" />
                    {accounts.map((a) => (
                      <Select.Item
                        key={a.id}
                        value={a.id}
                        label={a.registeredName}
                        description={a.accountNumber || "Number unavailable"}
                      />
                    ))}
                  </>
                ) : filterView === "status" ? (
                  <>
                    <Select.Item value="all" label="All statuses" />
                    {CONSUMER_TICKET_STATUSES.map((value) => (
                      <Select.Item
                        key={value}
                        value={value}
                        label={consumerTicketStatusLabel(value)}
                      />
                    ))}
                    <Select.Item
                      value="pending"
                      label="Status update pending"
                    />
                  </>
                ) : filterView === "type" ? (
                  <>
                    <Select.Item value="all" label="All report types" />
                    {types.map((t) => (
                      <Select.Item key={t.id} value={t.id} label={t.title} />
                    ))}
                    {meta.busy && types.length === 0 ? (
                      <ContentSkeleton
                        layout="selection"
                        label="Loading report types"
                      />
                    ) : null}
                    {meta.error ? (
                      <Button
                        variant="outline"
                        onPress={refreshTypes}
                      >
                        Reload report types
                      </Button>
                    ) : null}
                  </>
                ) : (
                  Object.entries(sortLabels).map(([value, label]) => (
                    <Select.Item key={value} value={value} label={label} />
                  ))
                )}
              </Select>
            )}
          </BottomSheet.Body>
          {filterView === "filters" ? (
            <BottomSheet.Footer>
              <Button
                fullWidth
                disabled={draft.period === "custom" && !rangeValid}
                onPress={() => {
                  setApplied(draft);
                  setTab("all");
                  setFilters(false);
                }}
              >
                Apply filters
              </Button>
              <Button
                variant="ghost"
                fullWidth
                onPress={() => setDraft(defaultBrowseFilters)}
              >
                Reset filters
              </Button>
            </BottomSheet.Footer>
          ) : filterView === "dates" ? <BottomSheet.Footer><Button fullWidth disabled={!rangeValid} onPress={() => setFilterView("filters")}>Use selected dates</Button></BottomSheet.Footer> : null}
        </BottomSheet.Content>
      </BottomSheet>
    </View>
  );
}
