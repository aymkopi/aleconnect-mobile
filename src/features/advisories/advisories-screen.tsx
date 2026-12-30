import { DataNotice, DataState } from "@/components/data-state";
import { appScrollableBottomPadding } from "@/components/floating-app-bar";
import { MainPageHeader } from "@/components/main-page-header";
import { NotificationButton } from "@/components/notification-button";
import { Button } from "@/components/panelui/button";
import { EmptyState } from "@/components/panelui/empty-state";
import { Separator } from "@/components/panelui/separator";
import { Tabs } from "@/components/panelui/tabs";
import { Text } from "@/components/panelui/text";
import { PreviewLabel } from "@/components/preview-label";
import { SearchField } from "@/components/search-field";
import { useMainPageScroll } from "@/hooks/use-main-page-scroll";
import { useAuthSession } from "@/hooks/use-auth-session";
import { useConsumerAccount } from "@/hooks/use-consumer-account";
import { useManualRefresh } from "@/hooks/use-manual-refresh";
import { useRouter } from "expo-router";
import { Search } from "lucide-react-native";
import { NoActiveOutagesSpot } from "@/components/brand-icons";
import { useRef, useState } from "react";
import { GuideStep } from "@/context/app-guide-context";
import { FlatList, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocale } from "@/i18n/locale-context";
import type { MobilePublicUpdate } from "@/services/public-updates";
import { parseApiInstant } from "@/utils/manila-time";
import { matchesUpdate, selectHighlightedUpdate, updateRoute } from "./presentation";
import { FeaturedUpdateCard } from "./featured-update-card";
import { PublisherCard } from "./publisher-card";
import { useUpdateFeed } from "./use-update-feed";

const CARD_GAP = 16;
const CardSeparator = () => <View style={{ height: CARD_GAP }} />;

type UpdateSection = {
  key: string;
  title: string;
  items: MobilePublicUpdate[];
};

function groupUpdatesByRecency(
  rows: readonly MobilePublicUpdate[],
  now = Date.now(),
): UpdateSection[] {
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const thisWeek: MobilePublicUpdate[] = [];
  const earlier: MobilePublicUpdate[] = [];
  for (const row of rows) {
    const parsed = parseApiInstant(row.publishedAt);
    if (parsed && now - parsed.getTime() <= weekMs) {
      thisWeek.push(row);
    } else {
      earlier.push(row);
    }
  }
  const sections: UpdateSection[] = [];
  if (thisWeek.length) {
    sections.push({ key: "this_week", title: "This week", items: thisWeek });
  }
  if (earlier.length) {
    sections.push({ key: "earlier", title: "Earlier", items: earlier });
  }
  return sections;
}

export default function AdvisoriesScreen() {
  const { t } = useLocale();
  const insets = useSafeAreaInsets(),
    router = useRouter(),
    feed = useUpdateFeed();
  const scrollRef = useMainPageScroll<FlatList<UpdateSection>>(feed.reload);
  const feedOffset = useRef(0);
  const { session } = useAuthSession();
  const { accountContext } = useConsumerAccount();
  const { refresh, refreshing } = useManualRefresh(
    "advisories",
    feed.fixtures ? "fixture" : accountContext?.identityUserId ?? session?.user.id ?? "guest",
    () => (feed.fixtures ? undefined : feed.reload(true)),
    !feed.fixtures && feed.busy,
  );
  const { width, fontScale } = useWindowDimensions();
  const scrollTabs = fontScale > 1.15;
  const compactTabs = width < 360 && !scrollTabs;
  const [query, setQuery] = useState(""),
    [tab, setTab] = useState("all");
  const accountAddresses = (accountContext?.accounts ?? []).map((a) => a.address);
  const items = feed.items.filter((item) => matchesUpdate(item, query, tab));
  const hasData = feed.fixtures || !!feed.data;
  const filtered = !!query.trim() || tab !== "all";
  const highlight = selectHighlightedUpdate(items, accountAddresses);
  const featured = highlight?.item ?? null,
    stories = featured
      ? items.filter((item) => item.kind !== featured.kind || item.id !== featured.id)
      : [];
  const sections = groupUpdatesByRecency(stories);
  const storiesHeading =
    tab === "advisories"
      ? t("advisories.moreAdvisories")
      : tab === "feed"
        ? t("advisories.communityPosts")
        : t("advisories.recentUpdates");

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <FlatList<UpdateSection>
        className="flex-1"
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        data={sections}
        keyExtractor={(section) => section.key}
        renderItem={({ item: section }) => (
          <View className="gap-2">
            {sections.length > 1 ? (
              <Text size="xs" weight="medium" muted className="px-0.5">
                {section.title}
              </Text>
            ) : null}
            <View className="overflow-hidden rounded-lg bg-card">
              {section.items.map((item, rowIndex) => (
                <View key={`${item.kind}:${item.id}`}>
                  {rowIndex > 0 ? (
                    <View className="px-4">
                      <Separator />
                    </View>
                  ) : null}
                  <PublisherCard
                    item={item}
                    onPress={() => router.push(updateRoute(item))}
                  />
                </View>
              ))}
            </View>
          </View>
        )}
        ItemSeparatorComponent={CardSeparator}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: appScrollableBottomPadding(insets.bottom),
        }}
        refreshing={refreshing}
        onRefresh={refresh}
        ListHeaderComponent={
          <View className="gap-3" style={{ paddingBottom: sections.length ? 8 : 8 }}>
            <PreviewLabel />
            <MainPageHeader
              title={t("advisories.title")}
              action={<NotificationButton />}
            />
            <GuideStep
              chapter="advisories"
              target="search"
              onActivate={() =>
                scrollRef.current?.scrollToOffset({ offset: 0, animated: false })
              }
            >
              <SearchField
                value={query}
                onChangeText={setQuery}
                placeholder={t("advisories.searchPlaceholder")}
              />
            </GuideStep>
            <GuideStep
              chapter="advisories"
              target="tabs"
              onActivate={() =>
                scrollRef.current?.scrollToOffset({ offset: 0, animated: false })
              }
            >
              <Tabs
                defaultValue="all"
                value={tab}
                onValueChange={setTab}
                variant="pill"
                size="sm"
              >
                <Tabs.List
                  scrollable={scrollTabs}
                  className="gap-1 min-h-12 items-center"
                >
                  {[
                    ["all", t("advisories.tabAll")],
                    ["advisories", t("advisories.tabAdvisories")],
                    ["feed", t("advisories.tabFeed")],
                  ].map(([value, label]) => (
                    <Tabs.Trigger
                      key={value}
                      value={value}
                      className={
                        compactTabs
                          ? "min-h-10 py-1.5 px-1"
                          : "min-h-10 py-1.5 px-3"
                      }
                    >
                      {label}
                    </Tabs.Trigger>
                  ))}
                </Tabs.List>
              </Tabs>
            </GuideStep>
            {query ? (
              <View className="flex-row items-center gap-2">
                <Button variant="ghost" size="sm" onPress={() => setQuery("")}>
                  {t("search.clearSearch")}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onPress={() =>
                    router.push({
                      pathname: "/advisory/search",
                      params: { q: query },
                    })
                  }
                >
                  View matching updates
                </Button>
              </View>
            ) : null}
            {hasData &&
            (feed.data?.isStale ||
              (feed.error && feed.errorSource !== "more")) ? (
              <DataNotice
                title={
                  feed.error
                    ? "Could not refresh updates"
                    : "Showing saved updates"
                }
                description="The updates already loaded are still available. Connect and refresh for the latest notices."
                actionLabel={t("common.refresh")}
                busy={feed.busy}
                onAction={refresh}
              />
            ) : null}
            <GuideStep
              chapter="advisories"
              target="feed"
              style={{ gap: CARD_GAP }}
              title={
                featured
                  ? undefined
                  : feed.error && !hasData
                    ? "Reconnect for updates"
                    : "Updates appear here"
              }
              description={
                featured
                  ? undefined
                  : feed.error && !hasData
                    ? "The feed could not load. Close the guide and choose Try again to reconnect. Public notices remain available to guests."
                    : "Published notices and posts will appear here. Open an available card for schedules, affected areas and the full message."
              }
              onLayout={(event) => {
                feedOffset.current = event.nativeEvent.layout.y;
              }}
              onActivate={() =>
                scrollRef.current?.scrollToOffset({
                  offset: feedOffset.current,
                  animated: false,
                })
              }
            >
              {featured && highlight ? (
                <>
                  <View className="gap-2">
                    <Text size="base" weight="semibold" className="leading-snug">
                      {tab === "advisories"
                        ? "Highlighted advisory"
                        : tab === "feed"
                          ? "Highlighted post"
                          : "Highlighted for you"}
                    </Text>
                    <FeaturedUpdateCard
                      item={featured}
                      reason={highlight.reason}
                      onPress={() => router.push(updateRoute(featured))}
                    />
                  </View>
                  {stories.length ? (
                    <Text
                      size="base"
                      weight="semibold"
                      className="pt-1 leading-snug"
                    >
                      {storiesHeading}
                    </Text>
                  ) : null}
                </>
              ) : !hasData && (feed.busy || feed.authLoading) ? (
                <DataState
                  loading
                  loadingLayout="advisory"
                  title={t("home.loadingUpdates")}
                />
              ) : feed.signIn ? (
                <DataState
                  title="Sign in to see your updates"
                  description="View advisories for the service accounts you can access."
                  actionLabel={t("auth.welcomeSignIn")}
                  onAction={() =>
                    router.push({
                      pathname: "/sign-in",
                      params: { returnTo: "/advisories" },
                    })
                  }
                />
              ) : !hasData && feed.error ? (
                <DataState
                  title="ALECO updates couldn’t load"
                  description="Reconnect and try again to get the latest notices."
                  actionLabel={t("common.retry")}
                  onAction={refresh}
                  busy={feed.busy}
                />
              ) : filtered ? (
                <DataState
                  icon={Search}
                  title={t("advisories.noMatches")}
                  description={
                    feed.data?.nextCursor
                      ? "There may be matches in earlier updates. Load more to keep searching."
                      : t("advisories.noMatchesBody")
                  }
                />
              ) : (
                <EmptyState
                  size="sm"
                  className="flex-none"
                  style={{ minHeight: 280 }}
                  accessibilityLiveRegion="polite"
                >
                  <EmptyState.Header>
                    <NoActiveOutagesSpot size={88} />
                    <EmptyState.Title
                      accessibilityRole="header"
                      className="text-lg leading-7"
                    >
                      {t("advisories.emptyTitle")}
                    </EmptyState.Title>
                    <EmptyState.Description>
                      {t("advisories.emptyBody")}
                    </EmptyState.Description>
                  </EmptyState.Header>
                  <EmptyState.Content>
                    <Button
                      variant="outline"
                      fullWidth
                      onPress={() => router.push("/services")}
                    >
                      {t("services.title")}
                    </Button>
                  </EmptyState.Content>
                </EmptyState>
              )}
            </GuideStep>
          </View>
        }
        ListFooterComponent={
          <View className="pt-3 gap-3">
            {feed.error && feed.errorSource === "more" ? (
              <DataNotice
                title="Earlier updates couldn’t load"
                description="The updates above are still available. Retry without losing your place."
              />
            ) : null}
            {feed.data?.nextCursor && !feed.data?.isStale ? (
              <Button
                variant="outline"
                loading={feed.busy}
                onPress={() => void feed.loadMore()}
              >
                {feed.errorSource === "more"
                  ? t("common.retry")
                  : t("common.loadMore")}
              </Button>
            ) : null}
          </View>
        }
      />
    </View>
  );
}
