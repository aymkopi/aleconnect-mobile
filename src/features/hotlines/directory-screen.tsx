import { useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ScrollView, View } from "react-native";
import { ArrowDownAZ, ArrowUpZA, Phone, Search } from "lucide-react-native";
import { resolveHotlineCategoryIcon } from "@/components/brand-icons";
import { DataNotice, DataState } from "@/components/data-state";
import { Button } from "@/components/panelui/button";
import { Text } from "@/components/panelui/text";
import { SearchField } from "@/components/search-field";
import { useVisualPreview } from "@/context/visual-preview-context";
import { fixtureHotlines } from "@/features/main-fixtures";
import { ReportPage } from "@/features/reports/components/report-page";
import { useAppColors } from "@/hooks/use-app-colors";
import { useAuthSession } from "@/hooks/use-auth-session";
import { useManualRefresh } from "@/hooks/use-manual-refresh";
import { useScopedRead } from "@/hooks/use-scoped-read";
import { useLocale } from "@/i18n/locale-context";
import { fetchHotlines } from "@/services/hotlines";
import { ContactCard } from "./contact-card";
import { EmergencyCard } from "./emergency-card";

function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

export default function HotlineDirectoryScreen() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const { session } = useAuthSession();
  const { publicFixtures: fixtures } = useVisualPreview();
  const [foreground] = useAppColors(["foreground"]);
  const params = useLocalSearchParams<{ q?: string }>();
  const [query, setQuery] = useState(
    typeof params.q === "string" ? params.q : "",
  );
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState<"az" | "za">("az");

  const data = useScopedRead(fixtures ? null : "hotline-directory", (force) =>
    fetchHotlines({ force }),
  );
  const { refresh, refreshing } = useManualRefresh(
    "hotlines",
    fixtures ? "fixture" : (session?.user.id ?? "guest"),
    () => (fixtures ? undefined : data.reload(true)),
    !fixtures && data.busy,
  );

  const categories = fixtures ? fixtureHotlines : (data.data?.categories ?? []);
  const trimmedQuery = query.trim().toLowerCase();
  const queryDigits = digitsOnly(trimmedQuery);

  const groups = categories
    .filter((c) => category === "all" || c.id === category)
    .map((c) => ({
      ...c,
      agencies: c.agencies
        .filter((a) => {
          if (!trimmedQuery) return true;
          const haystack = [
            c.name,
            a.name,
            a.description,
            a.address,
            ...a.contacts.flatMap((p) => [p.number, p.label, p.type]),
          ]
            .join(" ")
            .toLowerCase();
          if (haystack.includes(trimmedQuery)) return true;
          return (
            queryDigits.length >= 3 &&
            a.contacts.some((p) => digitsOnly(p.number).includes(queryDigits))
          );
        })
        .sort((a, b) =>
          sort === "za"
            ? b.name.localeCompare(a.name)
            : a.name.localeCompare(b.name),
        ),
    }))
    .filter((c) => c.agencies.length);

  const SortIcon = sort === "az" ? ArrowDownAZ : ArrowUpZA;
  const isFiltered = !!trimmedQuery || category !== "all";

  return (
    <ReportPage
      title={locale === "en" ? "All hotlines" : t("hotlines.directoryTitle")}
      refreshing={refreshing}
      onRefresh={refresh}
      onBack={() =>
        router.canGoBack() ? router.back() : router.replace("/hotlines")
      }
    >
      <View className="flex-row items-center gap-2">
        <View className="flex-1">
          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder={
              locale === "en"
                ? "Search name, number or category"
                : t("hotlines.searchPlaceholder")
            }
          />
        </View>
        <Button
          size="icon"
          variant="secondary"
          className="rounded-lg"
          style={{ width: 48, height: 48 }}
          accessibilityLabel={`${t("common.sort")}: ${
            sort === "az" ? "A–Z, switch to Z–A" : "Z–A, switch to A–Z"
          }`}
          onPress={() => setSort((prev) => (prev === "az" ? "za" : "az"))}
        >
          <SortIcon size={18} color={foreground} />
        </Button>
      </View>

      {categories.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          style={{ marginHorizontal: -16, flexGrow: 0 }}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
        >
          <Button
            size="sm"
            variant={category === "all" ? "primary" : "secondary"}
            className="rounded-full"
            hitSlop={4}
            accessibilityState={{ selected: category === "all" }}
            onPress={() => setCategory("all")}
          >
            {locale === "en" ? "All" : t("hotlines.allCategories")}
          </Button>
          {categories.map((c) => {
            const selected = category === c.id;
            return (
              <Button
                key={c.id}
                size="sm"
                variant={selected ? "primary" : "secondary"}
                className="rounded-full"
                hitSlop={4}
                accessibilityState={{ selected }}
                onPress={() => setCategory(c.id)}
              >
                {c.name}
              </Button>
            );
          })}
        </ScrollView>
      ) : null}

      {!fixtures && !data.data && data.busy ? (
        <DataState
          loading
          loadingLayout="contact"
          title={t("hotlines.loadingDirectory")}
        />
      ) : null}
      {!fixtures && !data.data && data.error ? (
        <DataState
          title={t("hotlines.directoryFailed")}
          description={t("hotlines.directoryFailedBody")}
          actionLabel={t("common.retry")}
          onAction={refresh}
        />
      ) : null}
      {data.data && (data.error || data.data.isStale) ? (
        <DataNotice
          title={
            data.error ? "Could not refresh contacts" : "Showing saved contacts"
          }
          description="The directory may have changed. Connect and refresh to check current contact details."
          actionLabel={locale === "en" ? "Refresh directory" : t("common.refresh")}
          onAction={refresh}
          busy={data.busy}
        />
      ) : null}

      <View className="gap-5 pt-1">
        {category === "all" && !trimmedQuery ? (
          <View className="gap-2.5">
            <Text size="sm" weight="semibold" className="px-0.5">
              {t("hotlines.emergencyHeading")}
            </Text>
            <EmergencyCard />
          </View>
        ) : null}

        {groups.map((c) => {
          const CategoryIcon = resolveHotlineCategoryIcon(c.name);
          return (
            <View className="gap-2.5" key={c.id}>
              <View className="flex-row items-center gap-2 px-0.5">
                <CategoryIcon size={24} />
                <Text size="sm" weight="semibold" className="flex-1 min-w-0">
                  {c.name}
                </Text>
              </View>
              <View className="gap-3">
                {c.agencies.map((a) => (
                  <ContactCard key={a.id} agency={a} disableActions={fixtures} />
                ))}
              </View>
            </View>
          );
        })}
      </View>

      {(fixtures || data.data) && !groups.length ? (
        <DataState
          icon={isFiltered ? Search : Phone}
          title={isFiltered ? t("hotlines.noMatches") : t("hotlines.noContacts")}
          description={
            isFiltered
              ? t("hotlines.noMatchesBody")
              : "ALECO has not published contacts in this directory. Emergency calling is still available on Hotlines."
          }
          actionLabel={
            isFiltered ? t("hotlines.clearFilters") : t("hotlines.backToHotlines")
          }
          onAction={() => {
            if (isFiltered) {
              setCategory("all");
              setQuery("");
            } else {
              router.replace("/hotlines");
            }
          }}
        />
      ) : null}
    </ReportPage>
  );
}
