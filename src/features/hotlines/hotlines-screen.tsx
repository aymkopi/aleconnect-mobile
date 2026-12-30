import type { ScrollViewRef } from '@/components/panelui/refs';
import { DataNotice, DataState } from "@/components/data-state";
import { appScrollableBottomPadding } from "@/components/floating-app-bar";
import { MainPageHeader } from "@/components/main-page-header";
import { BottomSheet } from "@/components/panelui/bottom-sheet";
import { Button } from "@/components/panelui/button";
import { Checkbox } from "@/components/panelui/checkbox";
import { Text } from "@/components/panelui/text";
import { toast } from "@/components/panelui/toast";
import { PreviewLabel } from "@/components/preview-label";
import { SearchField } from "@/components/search-field";
import { useGuestAccess } from "@/context/guest-access-context";
import { GuideStep } from "@/context/app-guide-context";
import { useVisualPreview } from "@/context/visual-preview-context";
import { fixtureHotlines } from "@/features/main-fixtures";
import { useAuthSession } from "@/hooks/use-auth-session";
import { useMainPageScroll } from "@/hooks/use-main-page-scroll";
import { useManualRefresh } from "@/hooks/use-manual-refresh";
import { useScopedRead } from "@/hooks/use-scoped-read";
import { fetchHotlines, type HotlineCategory } from "@/services/hotlines";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { resolveHotlineCategoryIcon } from "@/components/brand-icons";
import { useEffect, useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocale } from "@/i18n/locale-context";
import { ContactCard } from "./contact-card";
import { EmergencyCard } from "./emergency-card";
export default function HotlinesScreen() {
  const insets = useSafeAreaInsets(),
    { session } = useAuthSession(),
    { publicFixtures: fixtures } = useVisualPreview(),
    router = useRouter(),
    { width, fontScale } = useWindowDimensions();
  const { locale, t } = useLocale();
  const { guest, requestSignIn } = useGuestAccess();
  const [query, setQuery] = useState(""),
    [category, setCategory] = useState<HotlineCategory | null>(null),
    [contactQuery, setContactQuery] = useState(""),
    [customize, setCustomize] = useState(false),
    [pinned, setPinned] = useState<{ key: string; ids: string[] } | null>(null);
  const data = useScopedRead(fixtures ? null : "hotlines", (force) =>
    fetchHotlines({ force }),
  );
  const scrollRef = useMainPageScroll<ScrollViewRef>(data.reload);
  const alecoOffset = useRef(0);
  const { refresh, refreshing } = useManualRefresh(
    "hotlines", fixtures ? "fixture" : session?.user.id ?? "guest",
    () => fixtures ? undefined : data.reload(true),
    !fixtures && data.busy,
  );
  const categories = fixtures ? fixtureHotlines : (data.data?.categories ?? []),
    agencies = categories.flatMap((c) => c.agencies);
  const aleco = agencies.find((a) => /aleco|albay electric/i.test(a.name)),
    others = categories.filter(
      (c) => !aleco || !c.agencies.some((a) => a.id === aleco.id),
    );
  const key = "hotlines_pinned_categories_v1:" + (session?.user.id ?? "guest");
  useEffect(() => {
    if (guest || fixtures) return;
    let active = true;
    void AsyncStorage.getItem(key)
      .then((value) => {
        if (!active) return;
        try {
          const ids = JSON.parse(value ?? "null");
          setPinned({
            key,
            ids: Array.isArray(ids)
              ? ids.filter((x): x is string => typeof x === "string")
              : others.slice(0, 4).map((c) => c.id),
          });
        } catch {
          setPinned({ key, ids: others.slice(0, 4).map((c) => c.id) });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [guest, fixtures, key, others.map((c) => c.id).join("|")]);
  const ids =
    !guest && pinned?.key === key
      ? pinned.ids
      : others.slice(0, 4).map((c) => c.id);
  function toggle(id: string, checked: boolean) {
    if (guest) {
      setCustomize(false);
      requestSignIn("/hotlines", "account");
      return;
    }
    const next = checked
      ? [...new Set([...ids, id])]
      : ids.filter((x) => x !== id);
    setPinned({ key, ids: next });
    if (!fixtures)
      void AsyncStorage.setItem(key, JSON.stringify(next)).catch(() =>
        toast.show({
          variant: "destructive",
          label: "Pins could not be saved",
        }),
      );
  }
  const matches = agencies.filter((a) =>
    (
      a.name +
      " " +
      a.description +
      " " +
      a.address +
      " " +
      a.contacts.map((c) => c.number).join(" ")
    )
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const sheetAgencies = (category?.agencies ?? []).filter((agency) =>
    [
      agency.name,
      agency.description,
      agency.address,
      ...agency.contacts.flatMap((contact) => [
        contact.number,
        contact.label,
        contact.type,
      ]),
    ]
      .join(" ")
      .toLowerCase()
      .includes(contactQuery.trim().toLowerCase()),
  );
  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView
        className="flex-1"
        ref={scrollRef}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: appScrollableBottomPadding(insets.bottom),
          gap: 12,
        }}
      >
        <PreviewLabel />
        <MainPageHeader title={t("hotlines.title")} />
        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder={t("hotlines.searchPlaceholder")}
        />
        <GuideStep chapter="hotlines" target="emergency" onActivate={() => scrollRef.current?.scrollTo({ y: 0, animated: false })}>
          <EmergencyCard />
        </GuideStep>
        <GuideStep chapter="hotlines" target="aleco" onLayout={(event) => { alecoOffset.current = event.nativeEvent.layout.y; }} onActivate={() => scrollRef.current?.scrollTo({ y: alecoOffset.current, animated: false })}>
        {!fixtures && !data.data && data.busy ? (
          <DataState
            loading
            loadingLayout="contact"
            title={t("hotlines.loadingDirectory")}
          />
        ) : !fixtures && !data.data && data.error ? (
          <DataState
            title={t("hotlines.directoryFailed")}
            description={
              locale === "en"
                ? "Reconnect and try again to get agency contacts. For an emergency, you can still hold to call 911."
                : t("hotlines.directoryFailedBody")
            }
            actionLabel={t("common.retry")}
            onAction={refresh}
          />
        ) : query ? (
          matches.length ? (
            matches.map((a) => (
              <ContactCard key={a.id} agency={a} disableActions={fixtures} />
            ))
          ) : (
            <DataState
              title={t("hotlines.noMatches")}
              description={
                locale === "en"
                  ? "Try another name, number or category."
                  : t("hotlines.noMatchesBody")
              }
              actionLabel={t("search.clearSearch")}
              onAction={() => setQuery("")}
            />
          )
        ) : aleco ? (
          <ContactCard agency={aleco} disableActions={fixtures} />
        ) : (
          <DataState
            title="No ALECO contacts published yet"
            description="Browse other agencies below. Emergency calling is still available above."
          />
        )}
        </GuideStep>
        {data.data && (data.error || data.data.isStale) ? (
          <DataNotice
            title={
              data.error
                ? "Could not refresh contacts"
                : "Showing saved contacts"
            }
            description="The directory may have changed. Connect and refresh to check current contact details."
            actionLabel="Refresh directory"
            busy={data.busy}
            onAction={refresh}
          />
        ) : null}
        {!query.trim() ? (
        <GuideStep chapter="hotlines" target="categories" className="gap-3" onActivate={() => scrollRef.current?.scrollToEnd({ animated: false })}>
        <View className="flex-row items-center justify-between">
          <Text size="base" weight="semibold" className="leading-snug">
            {guest ? t("hotlines.browseCategories") : t("hotlines.pinnedCategories")}
          </Text>
          <Button
            size="sm"
            variant="ghost"
            onPress={() =>
              guest ? requestSignIn("/hotlines", "account") : setCustomize(true)
            }
          >
            <Text className="text-primary" size="xs" weight="semibold">
              {guest ? t("hotlines.signInToPin") : t("hotlines.customize")}
            </Text>
          </Button>
        </View>
        <View className="flex-row flex-wrap gap-3">
          {others
            .filter(
              (c) =>
                ids.includes(c.id) &&
                (c.name.toLowerCase().includes(query.toLowerCase()) || !query),
            )
            .map((c) => {
              const Icon = resolveHotlineCategoryIcon(c.name);
              return (
                <Pressable
                  key={c.id}
                  accessibilityRole="button"
                  accessibilityLabel={c.name}
                  className="rounded-lg bg-card flex-row items-center gap-2 px-2.5 py-2.5"
                  style={{
                    width: Math.floor((width - 44) / 2),
                    height: Math.max(84, Math.ceil(68 * fontScale + 16)),
                  }}
                  onPress={() => setCategory(c)}
                >
                  <Icon size={34} />
                  <Text
                    size="sm"
                    weight="semibold"
                    numberOfLines={3}
                    ellipsizeMode="tail"
                    className="flex-1 leading-snug"
                  >
                    {c.name}
                  </Text>
                </Pressable>
              );
            })}
        </View>
        <Button
          variant="outline"
          fullWidth
          onPress={() => router.push("/hotline-directory")}
        >
          {t("hotlines.viewAll")}
        </Button>
        </GuideStep>
        ) : null}
      </ScrollView>

      <BottomSheet
        open={!!category}
        onOpenChange={(open) => {
          if (!open) {
            setCategory(null);
            setContactQuery("");
          }
        }}
      >
        <BottomSheet.Content size="auto">
          <BottomSheet.Header>
            <Text size="lg" weight="semibold">
              {category?.name}
            </Text>
          </BottomSheet.Header>
          <BottomSheet.Body className="gap-3">
            {category?.description ? (
              <Text muted size="sm">
                {category.description}
              </Text>
            ) : null}
            <SearchField
              value={contactQuery}
              onChangeText={setContactQuery}
              placeholder={
                category?.name === "ALECO contacts"
                  ? "Search ALECO contact"
                  : "Search contact name or number"
              }
            />
            {sheetAgencies.map((a) => (
              <ContactCard key={a.id} agency={a} disableActions={fixtures} />
            ))}
            {!sheetAgencies.length ? (
              <Text muted>
                {contactQuery
                  ? "No contacts match your search."
                  : "No contacts published in this category."}
              </Text>
            ) : null}
          </BottomSheet.Body>
        </BottomSheet.Content>
      </BottomSheet>
      <BottomSheet open={customize} onOpenChange={setCustomize}>
        <BottomSheet.Content>
          <BottomSheet.Header>
            <Text size="lg" weight="semibold">
              Pin your categories
            </Text>
          </BottomSheet.Header>
          <BottomSheet.Body className="gap-2">
            {others.map((c) => (
              <Checkbox
                key={c.id}
                checked={ids.includes(c.id)}
                onCheckedChange={(checked) => toggle(c.id, checked)}
                label={c.name}
                className="min-h-12"
              />
            ))}
          </BottomSheet.Body>
          <BottomSheet.Footer>
            <Button fullWidth onPress={() => setCustomize(false)}>
              {t("common.done")}
            </Button>
          </BottomSheet.Footer>
        </BottomSheet.Content>
      </BottomSheet>
    </View>
  );
}
