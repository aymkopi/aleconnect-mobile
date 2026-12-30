import { useState, type ReactNode } from "react";
import { Pressable, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowDownUp,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Tag,
} from "lucide-react-native";
import { ContentSkeleton } from "@/components/content-skeleton";
import { SearchField } from "@/components/search-field";
import { BottomSheet } from "@/components/panelui/bottom-sheet";
import { Button } from "@/components/panelui/button";
import { Calendar } from "@/components/panelui/calendar";
import { Checkbox } from "@/components/panelui/checkbox";
import { RadioGroup } from "@/components/panelui/radio-group";
import { Separator } from "@/components/panelui/separator";
import { Text } from "@/components/panelui/text";
import { useAppColors } from "@/hooks/use-app-colors";
import { useLocale } from "@/i18n/locale-context";
import type { LinkedAccount } from "@/features/accounts/contract";
import {
  dateRangeWithinBounds,
  defaultBrowseFilters,
  manilaDateKey,
  parseMultiFilter,
  reportPeriodLabels,
  reportPickerDate,
  reportPickerDateKey,
  toggleMultiFilter,
  validDateRange,
  type BrowseFilters,
} from "./browse-filter";
import { CONSUMER_TICKET_STATUSES, consumerTicketStatusLabel } from "./status";

export type ReportFilterView =
  | "filters"
  | "period"
  | "dates"
  | "account"
  | "status"
  | "type"
  | "sort"
  | "preview";

export const reportSortLabels: Record<BrowseFilters["sort"], string> = {
  newest: "Newest first",
  oldest: "Oldest first",
  updated: "Recently updated",
  status: "Status",
};

const ROW_ORDER = ["sort", "period", "account", "status", "type"] as const;

type MultiOption = { value: string; label: string; description?: string };

function MultiSummaryLabel(
  value: string,
  allLabel: string,
  resolveLabel: (id: string) => string,
) {
  const selected = parseMultiFilter(value);
  if (selected.length === 0) return allLabel;
  if (selected.length === 1) return resolveLabel(selected[0]);
  return `${selected.length} selected`;
}

export function ReportFiltersSheet({
  open,
  onOpenChange,
  view,
  onViewChange,
  draft,
  onDraftChange,
  onApply,
  defaultSort = defaultBrowseFilters.sort,
  accounts,
  types,
  typesLoading = false,
  typesError = null,
  onRetryTypes,
  previewContent,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  view: ReportFilterView;
  onViewChange: (view: ReportFilterView) => void;
  draft: BrowseFilters;
  onDraftChange: (updater: (prev: BrowseFilters) => BrowseFilters) => void;
  onApply: () => void;
  defaultSort?: BrowseFilters["sort"];
  accounts: readonly Pick<LinkedAccount, "id" | "registeredName" | "accountNumber">[];
  types: readonly { id: string; title: string }[];
  typesLoading?: boolean;
  typesError?: string | null;
  onRetryTypes?: () => void;
  previewContent?: ReactNode;
}) {
  const { locale, t } = useLocale();
  const { height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [primary, muted] = useAppColors(["primary", "muted-foreground"]);
  const [optionQuery, setOptionQuery] = useState("");
  const [headerHeight, setHeaderHeight] = useState(60);
  const [footerHeight, setFooterHeight] = useState(0);

  const changeView = (next: ReportFilterView) => {
    setOptionQuery("");
    onViewChange(next);
  };
  const handleOpenChange = (next: boolean) => {
    if (!next) setOptionQuery("");
    onOpenChange(next);
  };

  const today = manilaDateKey(new Date());
  const dateBounds = { start: "2026-01-01", end: today };
  const rangeValid = dateRangeWithinBounds(draft.start, draft.end, dateBounds);

  const titles: Record<ReportFilterView, string> = {
    filters: locale === "en" ? "Filter reports" : t("common.filters"),
    period: t("report.reportingPeriod"),
    dates: "Custom date range",
    account: "Service account",
    status: "Report status",
    type: t("report.typeLabel"),
    sort: locale === "en" ? "Sort by" : t("common.sort"),
    preview: "Fixture browse states",
  };

  const values: Record<(typeof ROW_ORDER)[number], string> = {
    sort: reportSortLabels[draft.sort],
    period:
      draft.period === "custom" && validDateRange(draft.start, draft.end)
        ? draft.start + " – " + draft.end
        : reportPeriodLabels[draft.period] ?? reportPeriodLabels.all,
    account: MultiSummaryLabel(
      draft.account,
      "All linked accounts",
      (id) => accounts.find((a) => a.id === id)?.registeredName || "Linked account",
    ),
    status: MultiSummaryLabel(draft.status, "All statuses", (id) =>
      id === "pending"
        ? "Status update pending"
        : consumerTicketStatusLabel(id),
    ),
    type: MultiSummaryLabel(
      draft.type,
      "All report types",
      (id) => types.find((item) => item.id === id)?.title || t("report.typeLabel"),
    ),
  };

  const isActive: Record<(typeof ROW_ORDER)[number], boolean> = {
    sort: draft.sort !== defaultSort,
    period: draft.period !== "all",
    account: parseMultiFilter(draft.account).length > 0,
    status: parseMultiFilter(draft.status).length > 0,
    type: parseMultiFilter(draft.type).length > 0,
  };

  const icons = {
    sort: ArrowDownUp,
    period: CalendarDays,
    account: CreditCard,
    status: Check,
    type: Tag,
  };

  const isMultiView = view === "account" || view === "status" || view === "type";
  const multiSelected = isMultiView ? parseMultiFilter(draft[view]) : [];
  const multiAllLabel =
    view === "account"
      ? "All linked accounts"
      : view === "status"
        ? "All statuses"
        : "All report types";

  const multiOptions: MultiOption[] =
    view === "account"
      ? accounts.map((a) => ({
          value: a.id,
          label: a.registeredName,
          description: a.accountNumber || "Number unavailable",
        }))
      : view === "status"
        ? [
            ...CONSUMER_TICKET_STATUSES.map((value) => ({
              value,
              label: consumerTicketStatusLabel(value),
            })),
            { value: "pending", label: "Status update pending" },
          ]
        : view === "type"
          ? types.map((item) => ({ value: item.id, label: item.title }))
          : [];

  const q = optionQuery.trim().toLowerCase();
  const visibleMultiOptions = q
    ? multiOptions.filter((opt) =>
        `${opt.label} ${opt.description ?? ""}`.toLowerCase().includes(q),
      )
    : multiOptions;

  const backTo = () =>
    changeView(view === "dates" ? "period" : "filters");

  const hasFooter =
    view === "filters" ||
    view === "account" ||
    view === "status" ||
    view === "type" ||
    view === "dates";
  const sheetChromeHeight =
    16 + Math.max(insets.bottom, 16) + headerHeight + (hasFooter ? footerHeight : 0);
  const bodyMaxHeight = Math.max(
    120,
    Math.floor(screenHeight * 0.5) - sheetChromeHeight,
  );

  return (
    <BottomSheet open={open} onOpenChange={handleOpenChange}>
      <BottomSheet.Content
        className="px-4"
        size="auto"
        onBack={view === "filters" || view === "preview" ? undefined : backTo}
      >
        <BottomSheet.Header
          onLayout={(event) => {
            const next = Math.ceil(event.nativeEvent.layout.height);
            if (next !== headerHeight) setHeaderHeight(next);
          }}
        >
          <View className="flex-row items-center gap-2">
            {view !== "filters" && view !== "preview" ? (
              <Button
                variant="ghost"
                size="icon"
                accessibilityLabel="Back to report filters"
                onPress={backTo}
              >
                <ChevronLeft size={20} color={primary} />
              </Button>
            ) : null}
            <Text weight="semibold" size="lg" accessibilityRole="header">
              {titles[view]}
            </Text>
          </View>
        </BottomSheet.Header>

        <BottomSheet.Body
          className="gap-3"
          style={{ maxHeight: bodyMaxHeight }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {view === "preview" ? (
            previewContent
          ) : view === "filters" ? (
            <View className="overflow-hidden rounded-lg bg-card">
              {ROW_ORDER.map((key, index) => {
                const Icon = icons[key];
                const active = isActive[key];
                return (
                  <View key={key}>
                    {index > 0 ? (
                      <View className="px-4">
                        <Separator />
                      </View>
                    ) : null}
                    <Pressable
                      accessibilityRole="combobox"
                      accessibilityLabel={titles[key]}
                      accessibilityValue={{ text: values[key] }}
                      onPress={() => changeView(key)}
                      className="flex-row items-center gap-3 px-4 py-3.5"
                      style={{ minHeight: 54 }}
                    >
                      <Icon size={18} color={active ? primary : muted} />
                      <Text
                        size="sm"
                        weight="medium"
                        className="flex-1 min-w-0"
                        numberOfLines={1}
                      >
                        {titles[key]}
                      </Text>
                      <Text
                        size="xs"
                        weight={active ? "semibold" : "normal"}
                        muted={!active}
                        numberOfLines={1}
                        className={
                          active
                            ? "max-w-[140px] text-primary"
                            : "max-w-[140px]"
                        }
                      >
                        {values[key]}
                      </Text>
                      <ChevronRight size={16} color={primary} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          ) : view === "period" ? (
            <>
              <RadioGroup
                className="gap-0 overflow-hidden rounded-lg bg-card"
                value={draft.period}
                accessibilityLabel={t("report.reportingPeriod")}
                onValueChange={(value) => {
                  if (value === "custom") {
                    onDraftChange((d) => ({
                      ...d,
                      period: value,
                      start: d.start || today,
                      end: d.end || today,
                    }));
                    onViewChange("dates");
                  } else {
                    onDraftChange((d) => ({
                      ...d,
                      period: value,
                      start: "",
                      end: "",
                    }));
                    onViewChange("filters");
                  }
                }}
              >
                {Object.entries(reportPeriodLabels).map(
                  ([value, label], index) => (
                    <View key={value}>
                      {index > 0 ? (
                        <View className="px-4">
                          <Separator />
                        </View>
                      ) : null}
                      <RadioGroup.Item
                        className="self-stretch px-4 py-3"
                        value={value}
                        label={label}
                      />
                    </View>
                  ),
                )}
              </RadioGroup>
              {draft.period === "custom" ? (
                <Button
                  variant="secondary"
                  onPress={() => onViewChange("dates")}
                >
                  Change dates
                </Button>
              ) : null}
            </>
          ) : view === "dates" ? (
            <>
              <Text size="sm" weight="medium" accessibilityLiveRegion="polite">
                Selected: {draft.start || "Start date"} –{" "}
                {draft.end || "End date"}
              </Text>
              <Calendar
                mode="range"
                bordered={false}
                locale="en-PH"
                captionLayout="dropdown"
                defaultMonth={reportPickerDate(today)}
                selectOutsideDays
                weekStartsOn="auto"
                minDate={reportPickerDate(dateBounds.start)}
                maxDate={reportPickerDate(today)}
                selected={
                  validDateRange(draft.start, draft.start)
                    ? {
                        from: reportPickerDate(draft.start),
                        ...(validDateRange(draft.end, draft.end)
                          ? { to: reportPickerDate(draft.end) }
                          : {}),
                      }
                    : undefined
                }
                onSelect={(range) =>
                  onDraftChange((d) => ({
                    ...d,
                    period: "custom",
                    start: range ? reportPickerDateKey(range.from) : "",
                    end: range?.to ? reportPickerDateKey(range.to) : "",
                  }))
                }
              />
              <Text size="xs" muted>
                January 1, 2026 through today. Filters use the report’s
                submission date.
              </Text>
              {!rangeValid ? (
                <Text size="xs" className="text-destructive">
                  Select a start date, then an end date.
                </Text>
              ) : null}
            </>
          ) : isMultiView ? (
            <>
              {view === "account" || view === "type" ? (
                <SearchField
                  value={optionQuery}
                  onChangeText={setOptionQuery}
                  placeholder={`Search ${titles[view].toLowerCase()}`}
                />
              ) : null}
              <View className="overflow-hidden rounded-lg bg-card">
                {!q ? (
                  <View className="px-4">
                    <Checkbox
                      className="py-3 items-center"
                      checked={multiSelected.length === 0}
                      label={multiAllLabel}
                      onCheckedChange={() =>
                        onDraftChange((d) => ({ ...d, [view]: "all" }))
                      }
                    />
                  </View>
                ) : null}
                {visibleMultiOptions.map((opt, idx) => (
                  <View key={opt.value}>
                    {!q || idx > 0 ? (
                      <View className="px-4">
                        <Separator />
                      </View>
                    ) : null}
                    <View className="px-4">
                      <Checkbox
                        className="py-3 items-center"
                        checked={multiSelected.includes(opt.value)}
                        label={opt.label}
                        description={opt.description}
                        onCheckedChange={() =>
                          onDraftChange((d) => ({
                            ...d,
                            [view]: toggleMultiFilter(d[view], opt.value),
                          }))
                        }
                      />
                    </View>
                  </View>
                ))}
                {visibleMultiOptions.length === 0 && q ? (
                  <Text size="sm" muted className="px-4 py-4">
                    No matching options.
                  </Text>
                ) : null}
              </View>
              {view === "type" && typesLoading && types.length === 0 ? (
                <ContentSkeleton
                  layout="selection"
                  label="Loading report types"
                />
              ) : null}
              {view === "type" && typesError && onRetryTypes ? (
                <Button variant="outline" onPress={onRetryTypes}>
                  Reload report types
                </Button>
              ) : null}
            </>
          ) : (
            <RadioGroup
              className="gap-0 overflow-hidden rounded-lg bg-card"
              value={draft.sort}
              accessibilityLabel={locale === "en" ? "Sort by" : t("common.sort")}
              onValueChange={(value) => {
                onDraftChange((d) => ({
                  ...d,
                  sort: value as BrowseFilters["sort"],
                }));
                onViewChange("filters");
              }}
            >
              {Object.entries(reportSortLabels).map(
                ([value, label], index) => (
                  <View key={value}>
                    {index > 0 ? (
                      <View className="px-4">
                        <Separator />
                      </View>
                    ) : null}
                    <RadioGroup.Item
                      className="self-stretch px-4 py-3"
                      value={value}
                      label={label}
                    />
                  </View>
                ),
              )}
            </RadioGroup>
          )}
        </BottomSheet.Body>

        {view === "filters" ? (
          <BottomSheet.Footer
            onLayout={(event) => {
              const next = Math.ceil(event.nativeEvent.layout.height) + 12;
              if (next !== footerHeight) setFooterHeight(next);
            }}
          >
            <Button
              fullWidth
              disabled={draft.period === "custom" && !rangeValid}
              onPress={onApply}
            >
              {locale === "en" ? "Apply filters" : t("common.apply")}
            </Button>
            <Button
              variant="ghost"
              fullWidth
              onPress={() =>
                onDraftChange(() => ({
                  ...defaultBrowseFilters,
                  sort: defaultSort,
                }))
              }
            >
              {locale === "en" ? "Reset filters" : t("common.reset")}
            </Button>
          </BottomSheet.Footer>
        ) : isMultiView ? (
          <BottomSheet.Footer
            onLayout={(event) => {
              const next = Math.ceil(event.nativeEvent.layout.height) + 12;
              if (next !== footerHeight) setFooterHeight(next);
            }}
          >
            <Button fullWidth onPress={() => onViewChange("filters")}>
              {multiSelected.length > 0
                ? `Done (${multiSelected.length} selected)`
                : "Done"}
            </Button>
            {multiSelected.length > 0 ? (
              <Button
                variant="ghost"
                fullWidth
                onPress={() =>
                  onDraftChange((d) => ({ ...d, [view]: "all" }))
                }
              >
                Clear selection
              </Button>
            ) : null}
          </BottomSheet.Footer>
        ) : view === "dates" ? (
          <BottomSheet.Footer
            onLayout={(event) => {
              const next = Math.ceil(event.nativeEvent.layout.height) + 12;
              if (next !== footerHeight) setFooterHeight(next);
            }}
          >
            <Button
              fullWidth
              disabled={!rangeValid}
              onPress={() => onViewChange("filters")}
            >
              Use selected dates
            </Button>
          </BottomSheet.Footer>
        ) : null}
      </BottomSheet.Content>
    </BottomSheet>
  );
}
