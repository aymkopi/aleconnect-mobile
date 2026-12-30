import { DataNotice, DataState } from "@/components/data-state";
import { Badge } from "@/components/panelui/badge";
import { BottomSheet } from "@/components/panelui/bottom-sheet";
import { Button } from "@/components/panelui/button";
import { RadioGroup } from "@/components/panelui/radio-group";
import { Separator } from "@/components/panelui/separator";
import { Tabs } from "@/components/panelui/tabs";
import { Text } from "@/components/panelui/text";
import { SearchField } from "@/components/search-field";
import { ReportPage } from "@/features/reports/components/report-page";
import { useAppColors } from "@/hooks/use-app-colors";
import { useManualRefresh } from "@/hooks/use-manual-refresh";
import { useLocale } from "@/i18n/locale-context";
import type {
  MobileNotification,
  MobileNotificationCategory,
} from "@/services/notifications";
import { useRouter } from "expo-router";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  FileText,
  Link,
  MapPin,
  Megaphone,
  Settings,
  SlidersHorizontal,
} from "lucide-react-native";
import { useRef, useState } from "react";
import {
  Pressable,
  SectionList,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { notificationFixtureNow } from "./fixtures";
import { NotificationGate, NotificationNotice } from "./notification-ui";
import {
  groupNotifications,
  matchesNotification,
  notificationCategories,
  notificationContext,
  notificationRoute,
  notificationTime,
} from "./presentation";
import {
  useNotificationAccess,
  useNotifications,
  type NotificationAccess,
} from "./use-notifications";

export default function NotificationsScreen() {
  const access = useNotificationAccess();
  return (
    <NotificationGate access={access}>
      <NotificationInbox key={access.key} access={access} />
    </NotificationGate>
  );
}

function NotificationInbox({ access }: { access: NotificationAccess }) {
  const router = useRouter();
  const { locale, t } = useLocale();
  const { height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | MobileNotificationCategory>(
    "all",
  );
  const [selectedAccount, setSelectedAccount] = useState("all");
  const [unread, setUnread] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [view, setView] = useState("filters");
  const [fixtureState, setFixtureState] = useState("loaded");
  const [draft, setDraft] = useState({ category, account: selectedAccount });
  const [retryItem, setRetryItem] = useState<MobileNotification | null>(null);
  const [headerHeight, setHeaderHeight] = useState(60);
  const [footerHeight, setFooterHeight] = useState(0);
  const [primary, muted] = useAppColors(["primary", "muted-foreground"]);
  const accountId =
    selectedAccount === "all" ||
    access.account?.authorizedServiceAccountIds.includes(selectedAccount)
      ? selectedAccount
      : "all";
  const feed = useNotifications(access, category, accountId, unread);
  const list = useRef<SectionList<MobileNotification>>(null);
  const preview = access.fixtures ? fixtureState : "loaded";
  const rows =
    preview === "empty" || preview === "loading" || preview === "error"
      ? []
      : feed.rows.filter((row) => matchesNotification(row, query));
  const sections = groupNotifications(
    rows,
    access.fixtures ? notificationFixtureNow : new Date(),
  );
  const busy = feed.busy || preview === "loading";
  const stale = feed.data?.isStale || preview === "offline";
  const more = Boolean(feed.data?.nextCursor) && !stale;
  const error =
    preview === "error"
      ? "Notifications could not load. Try again."
      : feed.error;
  const hasData = access.fixtures
    ? !["loading", "error"].includes(preview)
    : !!feed.data;
  const pageError = preview === "page-error" || feed.errorSource === "more";
  const activeFilterCount =
    (category !== "all" ? 1 : 0) + (accountId !== "all" ? 1 : 0);
  const openFilters = () => {
    setDraft({ category, account: accountId });
    setView("filters");
    setSheet(true);
  };
  const { refresh, refreshing } = useManualRefresh(
    "notifications",
    access.fixtures
      ? "fixture"
      : (access.account?.identityUserId ?? access.options.userId),
    () => (access.fixtures ? setFixtureState("loaded") : feed.reload(true)),
    !access.fixtures && feed.busy,
  );
  const open = async (item: MobileNotification) => {
    if (feed.mutation.busy) return;
    setRetryItem(item);
    if (access.fixtures && preview === "read-error") {
      setFixtureState("read-error-shown");
      return;
    }
    const destination =
      access.account && notificationRoute(item, access.account);
    if (!destination) return;
    if (!item.isRead && !stale && !(await feed.mutate(item))) return;
    if (access.isCurrent()) router.push(destination);
  };
  const count = !hasData || preview === "empty" ? 0 : feed.unreadCount;
  const hasFooter = view === "filters";
  const sheetChromeHeight =
    16 +
    Math.max(insets.bottom, 16) +
    headerHeight +
    (hasFooter ? footerHeight : 0);
  const bodyMaxHeight = Math.max(
    120,
    Math.floor(screenHeight * 0.5) - sheetChromeHeight,
  );
  const authorizedAccounts =
    access.account?.accounts.filter((account) =>
      access.account!.authorizedServiceAccountIds.includes(account.id),
    ) ?? [];

  return (
    <ReportPage
      title={t("notifications.title")}
      scroll={false}
      onBack={() =>
        router.canGoBack() ? router.back() : router.replace("/home")
      }
      headerAction={
        <Button
          variant="ghost"
          size="icon"
          style={{ width: 44, height: 44 }}
          hitSlop={2}
          accessibilityLabel={
            locale === "en"
              ? "Alerts settings"
              : t("notifications.settingsTitle")
          }
          onPress={() => router.push("/notification-settings")}
        >
          <Settings size={20} color={muted} />
        </Button>
      }
    >
      <View className="gap-2.5 pb-2" style={{ marginTop: -4 }}>
        <View
          className="flex-row items-center justify-between"
          style={{ minHeight: 36 }}
        >
          <Text size="xs" muted weight="medium">
            {!hasData
              ? busy
                ? locale === "en"
                  ? "Checking for updates…"
                  : t("common.loading")
                : "Updates unavailable"
              : count
                ? `${count} unread update${count === 1 ? "" : "s"}`
                : locale === "en"
                  ? "All caught up"
                  : t("notifications.emptyTitle")}
          </Text>
          <Button
            variant="ghost"
            size="sm"
            className="min-h-10 px-2"
            labelClassName="text-xs font-semibold text-primary"
            disabled={
              !hasData ||
              !count ||
              busy ||
              stale ||
              feed.readOnly ||
              feed.data?.accessDenied
            }
            loading={feed.mutation.busy}
            onPress={() => {
              setRetryItem(null);
              if (preview === "read-error") setFixtureState("read-error-shown");
              else void feed.mutate();
            }}
          >
            {t("notifications.markAllRead")}
          </Button>
        </View>

        <View className="flex-row items-center gap-2">
          <View className="flex-1">
            <SearchField
              value={query}
              onChangeText={setQuery}
              placeholder={
                locale === "en"
                  ? "Search notifications"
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
                activeFilterCount
                  ? `${t("common.filters")}, ${activeFilterCount} active`
                  : t("common.filters")
              }
              onPress={openFilters}
            >
              <SlidersHorizontal size={18} color={primary} />
            </Button>
            {activeFilterCount > 0 ? (
              <Badge
                pointerEvents="none"
                accessible={false}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                count={activeFilterCount}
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

        <Tabs
          defaultValue="all"
          value={unread ? "unread" : "all"}
          onValueChange={(value) => {
            setUnread(value === "unread");
            if (sections.length && sections[0]?.data.length)
              list.current?.scrollToLocation({
                sectionIndex: 0,
                itemIndex: 0,
                animated: false,
              });
          }}
          variant="pill"
          size="sm"
        >
          <Tabs.List
            accessibilityLabel="Notification read status"
            className="gap-1 min-h-12 items-center"
          >
            <Tabs.Trigger value="all" className="min-h-10 py-1.5 px-3">
              {t("notifications.tabAll")}
            </Tabs.Trigger>
            <Tabs.Trigger value="unread" className="min-h-10 py-1.5 px-3">
              <View className="flex-row items-center gap-1.5">
                <Text
                  size="xs"
                  weight="semibold"
                  className={
                    unread
                      ? "text-primary-foreground"
                      : "text-muted-foreground"
                  }
                >
                  {t("notifications.tabUnread")}
                </Text>
                {count > 0 ? (
                  <Badge
                    variant={unread ? "secondary" : "default"}
                    className="self-center rounded-full px-1.5 py-0"
                    labelClassName="text-xs font-semibold leading-4"
                  >
                    {count}
                  </Badge>
                ) : null}
              </View>
            </Tabs.Trigger>
          </Tabs.List>
        </Tabs>
      </View>

      <SectionList
        ref={list}
        sections={sections}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshing={refreshing}
        onRefresh={refresh}
        renderSectionHeader={({ section }) => (
          <Text size="xs" weight="medium" muted className="px-0.5 pb-2 pt-4">
            {section.title}
          </Text>
        )}
        ListHeaderComponent={
          <View className="gap-3">
            {feed.readOnly ? (
              <NotificationNotice title="Read-only preview">
                Viewing live inbox rows is allowed; read actions are paused in
                this preview.
              </NotificationNotice>
            ) : null}
            {access.fixtures ? (
              <Button
                variant="ghost"
                size="sm"
                onPress={() => {
                  setView("preview");
                  setSheet(true);
                }}
              >
                Choose fixture state
              </Button>
            ) : null}
            {query && more ? (
              <Text size="xs" muted>
                Search covers loaded notifications. Load earlier updates to
                search more.
              </Text>
            ) : null}
            {stale ? (
              <View className="rounded-lg bg-warning-subtle p-3 gap-1">
                <Text size="sm" weight="semibold">
                  Showing saved notifications
                </Text>
                <Text size="xs">
                  Connect to the internet to check for new updates.
                </Text>
                <Button variant="ghost" size="sm" onPress={refresh}>
                  Refresh notifications
                </Button>
              </View>
            ) : null}
            {feed.data?.accessDenied ? (
              <>
                <NotificationNotice title="Notification access changed">
                  Sign in with the intended account or refresh account access
                  before viewing private updates.
                </NotificationNotice>
                <Button onPress={() => router.push("/sign-in")}>
                  {t("auth.signInTitle")}
                </Button>
                <Button
                  variant="outline"
                  onPress={() =>
                    void access
                      .refreshConsumerAccount()
                      .then(() => feed.reload(true))
                      .catch(() => undefined)
                  }
                >
                  Refresh account access
                </Button>
              </>
            ) : null}
            {hasData && error && !pageError ? (
              <DataNotice
                title="Could not refresh notifications"
                description="Your loaded updates are still available. Connect and refresh for the latest activity."
                actionLabel="Refresh notifications"
                onAction={refresh}
                busy={busy}
              />
            ) : null}
            {feed.mutation.error || preview === "read-error-shown" ? (
              <>
                <NotificationNotice
                  title="Read status could not be saved"
                  danger
                >
                  {feed.mutation.error ||
                    "Your notification is still unread. Connect and try again."}
                </NotificationNotice>
                <Button
                  variant="outline"
                  onPress={() => {
                    setFixtureState("loaded");
                    if (retryItem) void open(retryItem);
                    else void feed.mutate();
                  }}
                >
                  Retry read action
                </Button>
              </>
            ) : null}
          </View>
        }
        renderItem={({ item, index, section }) => {
          const isFirst = index === 0;
          const isLast = index === section.data.length - 1;
          const Icon =
            item.entityType === "account_linking"
              ? Link
              : item.category === "area_incidents"
                ? MapPin
                : item.category === "report_updates"
                  ? FileText
                  : item.category === "advisories" &&
                      !/billing|collection|payment/i.test(item.title)
                    ? Megaphone
                    : Bell;
          const iconBg = item.isRead
            ? "bg-muted"
            : item.category === "area_incidents"
              ? "bg-warning-soft"
              : item.category === "advisories"
                ? "bg-info-soft"
                : "bg-accent";
          const radiusClass =
            isFirst && isLast
              ? "rounded-lg"
              : isFirst
                ? "rounded-t-lg"
                : isLast
                  ? "rounded-b-lg"
                  : "";
          const urgent =
            item.severity === "High" || item.severity === "Critical";

          return (
            <View
              className={`overflow-hidden ${radiusClass} ${item.isRead ? "bg-card" : "bg-notification-unread"}`}
            >
              {!isFirst ? (
                <View className="px-4">
                  <Separator />
                </View>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.isRead ? "Read" : "Unread"}: ${item.title}. ${notificationContext(item)}`}
                disabled={feed.mutation.busy}
                onPress={() => void open(item)}
                className="flex-row items-start gap-3 px-4 py-3.5"
                style={{ minHeight: 68 }}
              >
                <View className="relative pt-0.5">
                  <View
                    className={`items-center justify-center rounded-full ${iconBg}`}
                    style={{ width: 36, height: 36 }}
                  >
                    <Icon size={18} color={item.isRead ? muted : primary} />
                  </View>
                  {!item.isRead ? (
                    <View
                      className="rounded-full bg-primary"
                      style={{
                        position: "absolute",
                        top: 2,
                        left: -2,
                        width: 8,
                        height: 8,
                      }}
                    />
                  ) : null}
                </View>

                <View className="flex-1 gap-1 min-w-0">
                  <View className="flex-row items-baseline justify-between gap-2">
                    <Text
                      size="sm"
                      weight={item.isRead ? "medium" : "semibold"}
                      numberOfLines={1}
                      className="flex-1 min-w-0"
                    >
                      {item.title}
                    </Text>
                    <Text size="xs" muted className="shrink-0">
                      {notificationTime(
                        item,
                        access.fixtures ? notificationFixtureNow : new Date(),
                      )}
                    </Text>
                  </View>
                  {item.description ? (
                    <Text
                      size="xs"
                      muted
                      numberOfLines={2}
                      className="leading-4"
                    >
                      {item.description}
                    </Text>
                  ) : null}
                  <View className="flex-row items-center gap-2 pt-0.5">
                    <Text
                      size="xs"
                      weight="medium"
                      numberOfLines={1}
                      className="flex-1 min-w-0 text-primary"
                    >
                      {notificationContext(item)}
                    </Text>
                    {urgent ? (
                      <Badge
                        variant="destructive"
                        className="rounded-full bg-destructive-subtle px-2 py-0.5"
                        labelClassName="text-xs font-medium leading-4 text-destructive"
                      >
                        {item.severity}
                      </Badge>
                    ) : null}
                  </View>
                </View>

                <View className="self-center pl-0.5">
                  <ChevronRight size={16} color={muted} />
                </View>
              </Pressable>
            </View>
          );
        }}
        ListEmptyComponent={
          !hasData && busy ? (
            <DataState
              loading
              loadingLayout="notification"
              title="Loading your updates"
            />
          ) : !hasData && error ? (
            <DataState
              title="Updates couldn’t be loaded"
              description="Check your connection and try again. This does not mean your inbox is empty."
              actionLabel={t("common.retry")}
              onAction={refresh}
            />
          ) : !feed.data?.accessDenied && hasData ? (
            <DataState
              icon={Bell}
              title={
                query
                  ? "No search results"
                  : unread
                    ? t("notifications.emptyTitle")
                    : category !== "all" || accountId !== "all"
                      ? "No matching notifications"
                      : "Your updates will appear here"
              }
              description={
                more
                  ? "There may be matches in earlier pages. Load earlier updates to keep searching."
                  : query
                    ? "Try another title, report reference or account."
                    : unread
                      ? "Your earlier updates are still available under All."
                      : locale === "en"
                        ? "Report activity and ALECO announcements will be collected in this inbox."
                        : t("notifications.emptyBody")
              }
              actionLabel={
                query
                  ? t("search.clearSearch")
                  : unread
                    ? "View all notifications"
                    : category !== "all" || accountId !== "all"
                      ? locale === "en"
                        ? "Reset filters"
                        : t("common.reset")
                      : "Browse advisories"
              }
              onAction={() => {
                if (query) setQuery("");
                else if (unread) setUnread(false);
                else if (category !== "all" || accountId !== "all") {
                  setCategory("all");
                  setSelectedAccount("all");
                } else router.push("/advisories");
              }}
            />
          ) : undefined
        }
        ListFooterComponent={
          <View className="py-4 gap-3">
            {pageError ? (
              <DataNotice
                title="Earlier updates couldn’t load"
                description="The updates above are still available. Retry without losing your place."
              />
            ) : null}
            {more || preview === "page-error" ? (
              <Button
                variant="outline"
                disabled={feed.mutation.busy}
                loading={busy}
                onPress={() =>
                  access.fixtures
                    ? setFixtureState("loaded")
                    : void feed.loadMore()
                }
              >
                {pageError
                  ? "Retry earlier updates"
                  : locale === "en"
                    ? "Load earlier updates"
                    : t("common.loadMore")}
              </Button>
            ) : stale && rows.length ? (
              <Text muted size="xs" className="text-center">
                Saved inbox. Refresh when connected
              </Text>
            ) : null}
          </View>
        }
      />

      <BottomSheet open={sheet} onOpenChange={setSheet}>
        <BottomSheet.Content
          className="px-4"
          size="auto"
          onBack={view === "preview" ? () => setView("filters") : undefined}
        >
          <BottomSheet.Header
            onLayout={(event) => {
              const next = Math.ceil(event.nativeEvent.layout.height);
              if (next !== headerHeight) setHeaderHeight(next);
            }}
          >
            <View className="flex-row items-center gap-2">
              {view === "preview" ? (
                <Button
                  variant="ghost"
                  size="icon"
                  accessibilityLabel="Back to filters"
                  onPress={() => setView("filters")}
                >
                  <ChevronLeft size={20} color={primary} />
                </Button>
              ) : null}
              <Text size="lg" weight="semibold">
                {view === "preview"
                  ? "Fixture notification states"
                  : "Filter notifications"}
              </Text>
            </View>
          </BottomSheet.Header>
          <BottomSheet.Body
            className="gap-3"
            style={{ maxHeight: bodyMaxHeight }}
            showsVerticalScrollIndicator={false}
          >
            {view === "preview" ? (
              <>
                <Text muted size="sm">
                  Sample content and actions stay in memory. No live
                  notification changes.
                </Text>
                {[
                  "loaded",
                  "empty",
                  "loading",
                  "offline",
                  "error",
                  "read-error",
                  "page-error",
                ].map((state) => (
                  <Button
                    key={state}
                    variant="ghost"
                    className="justify-start min-h-11"
                    onPress={() => {
                      setFixtureState(state);
                      setSheet(false);
                    }}
                  >
                    {state}
                  </Button>
                ))}
              </>
            ) : (
              <>
                <Text muted size="xs" weight="medium" className="px-0.5">
                  {t("hotlines.categoryLabel")}
                </Text>
                <RadioGroup
                  className="gap-0 overflow-hidden rounded-lg bg-card"
                  value={draft.category}
                  accessibilityLabel="Notification category"
                  onValueChange={(value) =>
                    setDraft((before) => ({
                      ...before,
                      category: value as typeof category,
                    }))
                  }
                >
                  {notificationCategories.map(({ value, label }, index) => (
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
                  ))}
                </RadioGroup>

                <Text muted size="xs" weight="medium" className="px-0.5 pt-1">
                  Service account
                </Text>
                <RadioGroup
                  className="gap-0 overflow-hidden rounded-lg bg-card"
                  value={draft.account}
                  accessibilityLabel="Notification service account"
                  onValueChange={(value) =>
                    setDraft((before) => ({ ...before, account: value }))
                  }
                >
                  <RadioGroup.Item
                    className="self-stretch px-4 py-3"
                    value="all"
                    label="All accounts"
                  />
                  {authorizedAccounts.map((account) => (
                    <View key={account.id}>
                      <View className="px-4">
                        <Separator />
                      </View>
                      <RadioGroup.Item
                        className="self-stretch px-4 py-3"
                        value={account.id}
                        label={account.registeredName}
                        description={
                          account.accountNumber
                            ? `ALECO ••${account.accountNumber.slice(-4)}`
                            : "Number unavailable"
                        }
                      />
                    </View>
                  ))}
                </RadioGroup>
              </>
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
                onPress={() => {
                  setCategory(draft.category);
                  setSelectedAccount(draft.account);
                  setSheet(false);
                }}
              >
                {locale === "en" ? "Show notifications" : t("common.apply")}
              </Button>
              <Button
                variant="ghost"
                fullWidth
                onPress={() => setDraft({ category: "all", account: "all" })}
              >
                {t("common.reset")}
              </Button>
            </BottomSheet.Footer>
          ) : null}
        </BottomSheet.Content>
      </BottomSheet>
    </ReportPage>
  );
}
