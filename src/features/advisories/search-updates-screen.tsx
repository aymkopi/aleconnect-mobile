import { useState } from "react";
import { useWindowDimensions } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ReportPage } from "@/features/reports/components/report-page";
import { Field } from "@/components/panelui/field";
import { SearchField } from "@/components/search-field";
import { Text } from "@/components/panelui/text";
import { Tabs } from "@/components/panelui/tabs";
import { Button } from "@/components/panelui/button";
import { EmptyState } from "@/components/panelui/empty-state";
import { DataState, DataNotice } from "@/components/data-state";
import { Search } from "lucide-react-native";
import { useLocale } from "@/i18n/locale-context";
import { PublisherCard } from "./publisher-card";
import { useUpdateFeed } from "./use-update-feed";
import { matchesUpdate, updateRoute } from "./presentation";
export default function SearchUpdatesScreen() {
  const { t } = useLocale();
  const params = useLocalSearchParams<{ q?: string }>(),
    router = useRouter(),
    feed = useUpdateFeed();
  const { width, fontScale } = useWindowDimensions();
  const scrollTabs = fontScale > 1.15;
  const compactTabs = width < 360 && !scrollTabs;
  const [query, setQuery] = useState(
      typeof params.q === "string" ? params.q : "",
    ),
    [tab, setTab] = useState("all");
  const items = feed.items.filter((item) => matchesUpdate(item, query, tab));
  const back = () =>
    router.canGoBack() ? router.back() : router.replace("/advisories");
  return (
    <ReportPage
      title={t("advisories.searchUpdatesTitle")}
      onBack={back}
      footer={
        <>
          <Text muted size="xs">Clear the search text. Your selected tab stays active.</Text>
          <Button
            variant="outline"
            fullWidth
            disabled={!query}
            onPress={() => setQuery("")}
          >
            {t("search.clearSearch")}
          </Button>
        </>
      }
    >
      <Field>
        <Field.Label>{t("advisories.searchUpdatesTitle")}</Field.Label>
        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder={t("advisories.searchUpdatesPlaceholder")}
        />
        <Field.Description>
          Search loaded advisories and posts. Load older updates to search
          further back.
        </Field.Description>
      </Field>
      <Tabs
        defaultValue="all"
        value={tab}
        onValueChange={setTab}
        variant="pill"
        size="sm"
      >
        <Tabs.List scrollable={scrollTabs} className="min-h-12 gap-1 items-center">
          {[
            ["all", t("advisories.tabAll")],
            ["advisories", t("advisories.tabAdvisories")],
            ["feed", t("advisories.tabFeed")],
          ].map(([value, label]) => (
            <Tabs.Trigger
              key={value}
              value={value}
              className={compactTabs ? "min-h-10 py-1.5 px-2" : "min-h-10 py-1.5 px-3"}
            >
              {label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
      </Tabs>
      {feed.authLoading || (feed.busy && !feed.data && !feed.fixtures) ? (
        <DataState loading loadingLayout="advisory" title={t("home.loadingUpdates")} />
      ) : feed.signIn ? (
        <EmptyState variant="card">
          <EmptyState.Title>Sign in to search your updates</EmptyState.Title>
          <EmptyState.Description>
            View advisories for the service accounts you can access.
          </EmptyState.Description>
          <EmptyState.Content>
            <Button onPress={() => router.push({ pathname: "/sign-in", params: { returnTo: "/advisories" } })}>{t("auth.welcomeSignIn")}</Button>
          </EmptyState.Content>
        </EmptyState>
      ) : feed.error && !feed.data ? (
        <DataState title={t("home.updatesFailed")} description={t("home.updatesFailedBody")} actionLabel={t("common.retry")} busy={feed.busy} onAction={() => void feed.reload(true)} />
      ) : (
        <>
          {feed.data && (feed.data.isStale || feed.error && feed.errorSource !== "more") ? <DataNotice title={feed.error ? "Could not refresh updates" : "Showing saved updates"} description="Your loaded updates are still available. Connect and refresh for the latest notices." actionLabel={t("common.refresh")} busy={feed.busy} onAction={() => void feed.reload(true)} /> : null}
          <Text weight="semibold" style={{ fontSize: 18, lineHeight: 26 }}>
            {t("advisories.recentUpdates")}
          </Text>
          {items.length ? (
            items.map((item) => (
              <PublisherCard
                key={item.kind + item.id}
                item={item}
                onPress={() => router.push(updateRoute(item))}
              />
            ))
          ) : (
            <DataState icon={Search} title={t("advisories.noMatches")} description={feed.data?.nextCursor ? "There may be matches in earlier pages. Load older updates to keep searching." : t("advisories.noMatchesBody")} />
          )}
          {feed.error && feed.errorSource === "more" ? <DataNotice title="Earlier updates couldn’t load" description="The updates above are still available. Retry without losing your place." /> : null}
          {feed.data?.nextCursor && !feed.data.isStale ? <Button variant="outline" loading={feed.busy} onPress={() => void feed.loadMore()}>{feed.errorSource === "more" ? t("common.retry") : t("common.loadMore")}</Button> : null}
          {!feed.fixtures ? (
            <Button
              variant="ghost"
              loading={feed.busy}
              onPress={() => void feed.reload(true)}
            >
              {t("common.refresh")}
            </Button>
          ) : null}
        </>
      )}
    </ReportPage>
  );
}
