import type { ScrollViewRef } from '@/components/panelui/refs';
import { ContentSkeleton } from "@/components/content-skeleton";
import { appScrollableBottomPadding } from "@/components/floating-app-bar";
import { Button } from "@/components/panelui/button";
import { Carousel } from "@/components/panelui/carousel";
import { Text } from "@/components/panelui/text";
import { PreviewLabel } from "@/components/preview-label";
import { SearchField } from "@/components/search-field";
import { NotificationButton } from "@/components/notification-button";
import { useGuestAccess } from "@/context/guest-access-context";
import { GuideStep, useAppGuide } from "@/context/app-guide-context";
import { useVisualPreview } from "@/context/visual-preview-context";
import { updateRoute } from "@/features/advisories/presentation";
import { PublisherCard } from "@/features/advisories/publisher-card";
import { fixtureUpdates } from "@/features/main-fixtures";
import { useAppColors } from "@/hooks/use-app-colors";
import { useAuthSession } from "@/hooks/use-auth-session";
import { useConsumerAccount } from "@/hooks/use-consumer-account";
import { useMainPageScroll } from "@/hooks/use-main-page-scroll";
import { useScopedRead } from "@/hooks/use-scoped-read";
import { fetchPublicUpdates } from "@/services/public-updates";
import { useFocusEffect, useRouter } from "expo-router";
import { ChevronRight, ExternalLink } from "lucide-react-native";
import {
  GuidesFaqIcon,
  LinkAccountIcon,
  NoActiveOutagesSpot,
  ReportIssueSpot,
  ReportOutageIcon,
  TrackTicketIcon,
} from "@/components/brand-icons";
import { useCallback, useRef, useState } from "react";
import {
  ImageBackground,
  Platform,
  Pressable,
  ScrollView,
  useWindowDimensions, type GestureResponderEvent,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useUniwind } from "uniwind";
import { getHomeLayout } from "./home-layout";
import { MANILA_TIME_ZONE } from "@/utils/manila-time";
import { useLocale } from "@/i18n/locale-context";
import { openContact } from "@/features/hotlines/contact-card";
const actions = [
  { labelKey: "home.actionReport", icon: ReportOutageIcon, route: "/reports/new", external: false },
  { labelKey: "home.actionBill", icon: TrackTicketIcon, route: "https://web.alecoinc.com.ph/billing-inquiry.html", external: true },
  { labelKey: "home.actionConnection", icon: LinkAccountIcon, route: "https://web.alecoinc.com.ph/newconnection.html", external: true },
  { labelKey: "home.actionMore", icon: GuidesFaqIcon, route: "/services", external: false },
] as const;
const UPDATE_CARD_GAP = 12;
const UPDATE_NEXT_CARD_PEEK = 28;
const UPDATE_SCREEN_GUTTER = 16;
const UPDATE_DRAG_TAP_SLOP = 8; const isRecentSlideChange = (lastAt: number) => Date.now() - lastAt < 400;

export default function HomeScreen() {
  const { t } = useLocale();
  const { guide } = useAppGuide();
  const { theme } = useUniwind();
  const insets = useSafeAreaInsets(),
    { height, width, fontScale } = useWindowDimensions(),
    router = useRouter();
  const { session } = useAuthSession(),
    { accountContext } = useConsumerAccount(),
    { publicFixtures: fixtures } = useVisualPreview();
  const { guest, openFeature } = useGuestAccess();

  const [focused, setFocused] = useState(false);
  const [cardHeights, setCardHeights] = useState<Record<string, number>>({});
  const pressOrigin = useRef<{ x: number; y: number } | null>(null);
  const lastIndexChangeAt = useRef(0);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  const [foreground, muted, primary] = useAppColors(["foreground", "muted-foreground", "primary"]);
  const userId = session?.user.id,
    scope = !fixtures
      ? [
          userId ? "private" : "public",
          userId,
          accountContext?.identityUserId,
          accountContext?.accessRevision,
        ].join(":")
      : null;
  const updates = useScopedRead(scope, (force) =>
    fetchPublicUpdates({
      userId: userId ?? "guest",
      publicOnly: !session,
      identityUserId: accountContext?.identityUserId,
      accessRevision: accountContext?.accessRevision,
      limit: 5,
      force,
    }),
  );
  const scrollRef = useMainPageScroll<ScrollViewRef>(updates.reload);
  const items = fixtures ? fixtureUpdates : (updates.data?.items ?? []);
  const name = fixtures
    ? "ka-ALECO"
    : (session?.user.name?.split(" ")[0] ?? "there");

  const hour = Number.parseInt(
    new Intl.DateTimeFormat("en-US", {
      timeZone: MANILA_TIME_ZONE,
      hour: "numeric",
      hour12: false,
    }).format(new Date()),
    10,
  ) % 24;

  const greeting =
    hour >= 5 && hour < 11
      ? t("home.greetMorning")
      : hour >= 11 && hour < 13
        ? t("home.greetNoon")
        : hour >= 13 && hour < 18
          ? t("home.greetAfternoon")
          : t("home.greetEvening");

  const cardKeys = items.map((item) => item.kind + ":" + item.id);
  const measuredHeights = cardKeys.map((key) => cardHeights[key]);
  // Fit the tallest slide without resizing the page as autoplay changes slides.
  const updateCardHeight = measuredHeights.length && measuredHeights.every(Boolean)
    ? Math.max(...measuredHeights)
    : undefined;
  const bottom = appScrollableBottomPadding(insets.bottom);
  const layout = getHomeLayout({
    height,
    top: insets.top,
    bottom,
    fontScale,
    preview: fixtures,
    updateCardHeight,
  });
  const carouselCardHeight = layout.cardHeight;
  const updateCardWidth =
    items.length > 1
      ? Math.max(240, width - UPDATE_SCREEN_GUTTER * 2 - UPDATE_CARD_GAP - UPDATE_NEXT_CARD_PEEK)
      : Math.max(240, width - UPDATE_SCREEN_GUTTER * 2);
  const handleUpdatePressIn = (event: GestureResponderEvent) => {
    pressOrigin.current = {
      x: event.nativeEvent.pageX,
      y: event.nativeEvent.pageY,
    };
  };
  const handleUpdatePress = (event: GestureResponderEvent, route: ReturnType<typeof updateRoute>) => {
    const origin = pressOrigin.current;
    pressOrigin.current = null;
    if (isRecentSlideChange(lastIndexChangeAt.current)) return;
    if (origin) {
      const dx = Math.abs(event.nativeEvent.pageX - origin.x);
      const dy = Math.abs(event.nativeEvent.pageY - origin.y);
      if (dx > UPDATE_DRAG_TAP_SLOP || dy > UPDATE_DRAG_TAP_SLOP) return;
    }
    router.push(route);
  };
  const refreshFailed = items.length > 0 && Boolean(updates.error);
  const savedUpdates = Boolean(updates.data?.isStale);
  return (
    <View className="flex-1 bg-background">
      <ScrollView
        ref={scrollRef}
        className="flex-1"
        scrollEnabled={layout.scrollRequired}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          minHeight: height,
          paddingBottom: bottom,
          gap: layout.gap,
        }}
      >
        <ImageBackground
          source={require("../../../assets/aleconnect/mayon.jpeg")}
          imageStyle={{
            borderBottomLeftRadius: 28,
            borderBottomRightRadius: 28,
          }}
          style={{
            height: layout.headerHeight + insets.top,
            overflow: "hidden",
            borderBottomLeftRadius: 28,
            borderBottomRightRadius: 28,
          }}
        >
          <View
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: theme === "dark" ? "#00060FAE" : "#0B2B43AE",
            }}
          />
          <View
            style={{
              paddingTop: insets.top + 10,
              paddingHorizontal: 16,
              paddingBottom: 14,
              flex: 1,
              justifyContent: "space-between",
              gap: 6,
            }}
          >
            <View
              className="flex-row items-center justify-between"
              style={{ height: 44 }}
            >
              <Text
                numberOfLines={1}
                className="flex-1 mr-3"
                style={{
                  color: "#FFFFFF",
                  fontSize: layout.denseHeader ? 18 : 12,
                  lineHeight: layout.denseHeader ? 24 : 18,
                  fontFamily: layout.denseHeader
                    ? "PlusJakartaSans_600SemiBold"
                    : "Inter_600SemiBold",
                  letterSpacing: layout.denseHeader ? 0 : 0.3,
                }}
              >
                {layout.denseHeader
                  ? guest
                    ? t("home.discoverTitle")
                    : `${greeting}, ${name}.`
                  : "ALEConnect"}
              </Text>
              <NotificationButton overImage />
            </View>
            {!layout.denseHeader ? (
              <View className="gap-1">
                <Text
                  numberOfLines={layout.compactHeader ? 1 : 2}
                  style={{
                    color: "#FFFFFF",
                    fontFamily: "PlusJakartaSans_600SemiBold",
                    fontSize: layout.compactHeader ? 21 : 27,
                    lineHeight: layout.compactHeader ? 26 : 33,
                  }}
                >
                  {guest
                    ? t("home.discoverTitle")
                    : layout.compactHeader
                      ? `${greeting}, ${name}.`
                      : `${greeting}, \n${name}.`}
                </Text>
                {!layout.compactHeader ? (
                  <Text
                    size="sm"
                    className="leading-5"
                    style={{ color: "#FFFFFF" }}
                  >
                    {guest
                      ? t("home.discoverSubtitle")
                      : "How can we help today?"}
                  </Text>
                ) : null}
              </View>
            ) : null}
            <GuideStep chapter="home" target="search" onActivate={() => scrollRef.current?.scrollTo({ y: 0, animated: false })}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Search services, reports and hotlines"
              onPress={() => router.push("/search")}
            >
              <View
                pointerEvents="none"
                importantForAccessibility="no-hide-descendants"
              >
                <SearchField
                  value=""
                  onChangeText={() => {}}
                  compact
                  placeholder={
                    guest
                      ? t("home.searchGuest")
                      : t("home.searchSignedIn")
                  }
                />
              </View>
            </Pressable>
            </GuideStep>
          </View>
        </ImageBackground>
        <View
          style={{
            flex: layout.scrollRequired ? 0 : 1,
            justifyContent: layout.scrollRequired ? "flex-start" : "space-evenly",
            gap: layout.gap,
          }}
        >
        <GuideStep chapter="home" target="shortcuts" className="px-4" style={{ gap: 10 }} onActivate={() => scrollRef.current?.scrollTo({ y: layout.scrollRequired ? layout.headerHeight : 0, animated: false })}>
          <PreviewLabel />
          <Text size="base" weight="semibold" className="leading-snug">
            {t("home.quickActions")}
          </Text>
          <View
            style={{
              paddingVertical: Math.min(layout.gridPadding, 6),
              marginHorizontal: -6,
            }}
          >
            <View
              className="flex-row flex-wrap"
              style={{ rowGap: Math.max(layout.rowGap, 10) }}
            >
              {actions.map(({ labelKey, icon: Icon, route, external }) => {
                const label = t(labelKey);
                return (
                <View key={labelKey} style={{ width: "50%", paddingHorizontal: 6 }}>
                <Pressable
                  className="rounded-lg bg-card"
                  accessibilityRole="button"
                  accessibilityLabel={
                    external
                      ? `${label.replace("\n", " ")}, opens external website`
                      : label.replace("\n", " ")
                  }
                  onPress={() => external ? void openContact(route) : openFeature(route, true)}
                  style={{
                    flexDirection: "row",
                    paddingHorizontal: width < 360 ? 8 : 12,
                    height: layout.tileHeight,
                    alignItems: "center",
                    justifyContent: "flex-start",
                    gap: 8,
                  }}
                >
                  <Icon size={width < 360 ? 38 : 42} />
                  <View className="flex-1 flex-row items-center gap-1">
                    <Text
                      weight="medium"
                      numberOfLines={2}
                      style={{
                        flex: 1,
                        fontSize: width < 360 ? 12 : 13,
                        lineHeight: 18,
                      }}
                    >
                      {label}
                    </Text>
                    {external ? (
                      <ExternalLink size={14} color={muted} {...(Platform?.OS === "web" ? {} : { accessibilityElementsHidden: true, importantForAccessibility: "no" as const })} />
                    ) : null}
                  </View>
                </Pressable>
                </View>
                );
              })}
            </View>
          </View>
        </GuideStep>
        <GuideStep chapter="home" target="updates" style={{ gap: 8 }} onActivate={() => scrollRef.current?.scrollToEnd({ animated: false })}>
          <View
            className="px-4 flex-row items-center justify-between"
            style={{ height: layout.headingHeight }}
          >
            <View className="flex-row items-center gap-2 flex-1">
              <Text size="base" weight="semibold" className="leading-snug">
                {t("home.fromAleco")}
              </Text>
              {refreshFailed ? (
                <Button
                  variant="ghost"
                  size="xs"
                  loading={updates.busy}
                  accessibilityLabel="Retry loading ALECO updates"
                  onPress={() => void updates.reload(true)}
                >
                  <Text size="xs" muted weight="medium">
                    {t("common.retry")}
                  </Text>
                </Button>
              ) : savedUpdates ? (
                <Text muted size="xs" numberOfLines={1} className="flex-1">
                  {t("common.saved")}
                </Text>
              ) : null}
            </View>
            <Button
              variant="ghost"
              size="xs"
              accessibilityLabel="See all ALECO updates"
              onPress={() => router.navigate("/advisories")}
            >
              <View className="flex-row items-center gap-0.5">
                <Text size="xs" className="text-primary" weight="semibold">
                  {t("common.seeAll")}
                </Text>
                <ChevronRight size={16} color={primary} />
              </View>
            </Button>
          </View>
          {items.length ? (
            <Carousel
              accessibilityLabel="From ALECO updates"
              align="start"
              itemSize={updateCardWidth}
              gap={UPDATE_CARD_GAP}
              loop={items.length > 1}
              autoplay={focused && guide?.id !== "home" && items.length > 1}
              autoplayInterval={6000}
              onIndexChange={() => {
                lastIndexChangeAt.current = Date.now();
              }}
            >
              <Carousel.Content
                style={{ height: carouselCardHeight, paddingLeft: UPDATE_SCREEN_GUTTER }}
              >
                {items.map((item, index) => {
                  const key = cardKeys[index];
                  return (
                    <Carousel.Item key={key} style={{ height: "auto", top: 0 }}>
                      <PublisherCard
                        item={item}
                        height={updateCardHeight}
                        onPressIn={handleUpdatePressIn}
                        onPress={(event) => handleUpdatePress(event, updateRoute(item))}
                        onContentHeight={(height) => {
                          if (height <= 0) return;
                          setCardHeights((current) => current[key] === height ? current : {
                            ...Object.fromEntries(cardKeys.map((key) => [key, current[key]])),
                            [key]: height,
                          });
                        }}
                      />
                    </Carousel.Item>
                  );
                })}
              </Carousel.Content>
            </Carousel>
          ) : updates.busy ? (
            <View
              className="mx-4"
              style={{ height: carouselCardHeight, overflow: "hidden" }}
            >
              <ContentSkeleton
                layout="advisory"
                count={1}
                label={t("home.loadingUpdates")}
              />
            </View>
          ) : (
            <View
              className="mx-4 rounded-lg bg-card p-3 flex-row items-center gap-3 overflow-hidden"
              style={{ height: carouselCardHeight }}
            >
              {!updates.busy && !updates.error ? (
                <NoActiveOutagesSpot size={56} />
              ) : null}
              <View className="flex-1 gap-1">
                <Text size="sm" weight="semibold" numberOfLines={2}>
                  {updates.busy
                    ? t("home.loadingUpdates")
                    : updates.error
                      ? t("home.updatesFailed")
                      : t("home.noUpdates")}
                </Text>
                {!updates.busy ? (
                  <Text muted size="xs" numberOfLines={1}>
                    {updates.error
                      ? t("home.updatesFailedBody")
                      : t("home.noUpdatesBody")}
                  </Text>
                ) : null}
              </View>
              {updates.error ? (
                <Button
                  size="sm"
                  variant="outline"
                  onPress={() => void updates.reload(true)}
                >
                  {t("common.retry")}
                </Button>
              ) : null}
            </View>
          )}
        </GuideStep>
        {!guest && accountContext && accountContext.accounts.length > 1 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Manage ${accountContext.accounts.length} linked service accounts`}
            className="mx-4 rounded-lg bg-card px-3 py-2.5 flex-row items-center justify-between gap-3"
            onPress={() => router.push("/profile/accounts")}
          >
            <View className="flex-1 gap-0.5">
              <Text weight="semibold" size="sm">
                {accountContext.accounts.length} {t("home.linkedAccounts")}
              </Text>
              <Text muted size="xs" numberOfLines={1}>
                {t("home.linkedAccountsHint")}
              </Text>
            </View>
            <ChevronRight size={18} color={foreground} />
          </Pressable>
        ) : null}
        <View
          className="mx-4 rounded-lg bg-card px-3 py-2 flex-row items-center justify-between gap-3"
          style={{ minHeight: layout.ctaHeight }}
        >
          <ReportIssueSpot size={52} />
          <Text
            weight="semibold"
            size="sm"
            className="flex-1 leading-5"
          >
            {guest
              ? t("home.guestCta")
              : t("home.signedInCta")}
          </Text>
          <Button
            size="sm"
            style={{ minHeight: 40, paddingHorizontal: 24 }}
            onPress={() =>
              router.push(
                guest
                  ? {
                      pathname: "/sign-in",
                      params: { returnTo: "/profile" },
                    }
                  : "/reports/new",
              )
            }
          >
            {guest ? t("auth.welcomeSignIn") : t("report.newTitle")}
          </Button>
        </View>
        </View>
      </ScrollView>
    </View>
  );
}
