import { useState } from "react";
import { Pressable, View } from "react-native";
import { type Href, useRouter, useLocalSearchParams } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Button } from "@/components/panelui/button";
import { useAppColors } from "@/hooks/use-app-colors";
import { useLocale } from "@/i18n/locale-context";
import { formatManilaDateTime } from "@/utils/manila-time";
import { Text } from "@/components/panelui/text";
import { DataState, DataNotice } from "@/components/data-state";
import { ReportPage } from "@/features/reports/components/report-page";
import { useScopedRead } from "@/hooks/use-scoped-read";
import { fetchAccountLinkRequests } from "@/services/account-link-requests";
import { consumerAccountLinkRequestStatusLabel, consumerAccountLinkRequestReviewMessage } from "@/features/accounts/status";
import {
  ProfileGate,
  ProfileHeading,
  ProfileNotice,
  DetailRow,
  useProfileBackGuard,
  type ProfileIdentity,
} from "./profile-ui";
import { profileFixtureRequests } from "./profile-fixtures";
export default function LinkRequestsScreen() {
  const { requestId } = useLocalSearchParams<{ requestId?: string }>();
  return (
    <ProfileGate>
      {(identity) => (
        <Requests
          identity={identity}
          initial={typeof requestId === "string" ? requestId : undefined}
        />
      )}
    </ProfileGate>
  );
}
function Requests({ identity, initial }: { identity: ProfileIdentity; initial?: string }) {
  const router = useRouter();
  const [primary] = useAppColors(["primary"]);
  const { t } = useLocale();
  const [selected, setSelected] = useState(initial ?? "");
  const ready =
    identity.account.sessionMode === "identity" && identity.account.capabilities.accountLinking;
  const read = useScopedRead(ready ? identity.key : null, async () => {
    if (identity.fixture) return profileFixtureRequests;
    const r = await fetchAccountLinkRequests();
    if (r.accessRevision !== identity.account.accessRevision)
      throw new Error("Account access changed. Return to Account and refresh.");
    return r.requests;
  });
  const request = read.data?.find((r) => r.requestId === selected);
  const back = () => {
    if (selected) {
      setSelected("");
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace("/profile/accounts");
  };
  useProfileBackGuard(!!selected, back);
  return (
    <>
      <ReportPage
        title={selected ? "Account-link request" : t("profile.linkRequestsTitle")}
        onBack={back}
        footer={
          selected ? (
            <Button variant="outline" onPress={back}>
              Back to requests
            </Button>
          ) : undefined
        }
      >
        {!ready ? (
          <ProfileNotice
            title="Email setup required"
            description="Account-link requests are available with email sign-in."
          />
        ) : read.busy && !read.data ? (
          <DataState loading title="Loading your account-link requests" />
        ) : !read.data ? (
          <DataState title="Your requests couldn’t load" description="Reconnect and retry before sending another request." actionLabel={t("common.retry")} onAction={() => void read.reload(true)} />
        ) : selected ? (
          <>
            {!request ? (
              <ProfileNotice
                title="Request unavailable"
                description="This request is not available to your current profile."
                danger
              />
            ) : (
              <>
                <ProfileHeading title={consumerAccountLinkRequestStatusLabel(request.status, request.isCurrentLink)} />
                <View className="gap-3 rounded-lg bg-card p-4">
                  <DetailRow
                    label="Requested account"
                    value={"ALECO ••" + (request.accountNumber ? request.accountNumber.slice(-4) : "----")}
                  />
                  <DetailRow label="Registered name" value={request.registeredName} />
                  <DetailRow
                    label="Submitted"
                    value={formatManilaDateTime(request.createdAt)}
                  />
                  {request.decidedAt ? (
                    <DetailRow
                      label="Updated"
                      value={formatManilaDateTime(request.decidedAt)}
                    />
                  ) : null}
                </View>
                <ProfileNotice
                  title="ALECO review"
                  description={consumerAccountLinkRequestReviewMessage(request)}
                />
                {request.status === "approved" ? (
                  <Button onPress={() => router.push("/profile/accounts")}>View ALECO accounts</Button>
                ) : request.status === "denied" ? (
                  <Button onPress={() => router.push("/profile/link-account")}>{t("common.retry")}</Button>
                ) : (
                  <Button onPress={() => router.push("/profile/help" as Href)}>
                    {t("auth.contactAleco")}
                  </Button>
                )}
              </>
            )}
          </>
        ) : (
          <>
            <ProfileHeading
              title="Your linking requests"
              description="Status updates appear here after ALECO reviews each request."
            />
            {!read.data.length ? (
              <DataState title="No link requests yet" description="Requests to add another ALECO account will appear here." actionLabel={t("profile.linkAccountTitle")} onAction={() => router.push("/profile/link-account")} />
            ) : (
              read.data.map((r) => (
                <Pressable
                  key={r.requestId}
                  accessibilityRole="button"
                  accessibilityLabel={
                    "View request for account ending " + (r.accountNumber ? r.accountNumber.slice(-4) : "unknown") + ", " + consumerAccountLinkRequestStatusLabel(r.status, r.isCurrentLink)
                  }
                  onPress={() => setSelected(r.requestId)}
                  className="flex-row items-center gap-3 rounded-lg bg-card p-3 min-h-16"
                >
                  <View className="flex-1 gap-1">
                    <Text size="sm" weight="semibold" className="text-primary">
                      {consumerAccountLinkRequestStatusLabel(r.status, r.isCurrentLink)}
                    </Text>
                    <Text size="sm" weight="medium">{r.registeredName}</Text>
                    <Text size="xs" muted>ALECO ••{r.accountNumber ? r.accountNumber.slice(-4) : "----"}</Text>
                    <Text size="xs" muted>
                      Sent {formatManilaDateTime(r.createdAt)}
                    </Text>
                  </View>
                  <ChevronRight size={18} color={primary} />
                </Pressable>
              ))
            )}
            <Button variant="outline" onPress={() => void read.reload(true)} loading={read.busy}>
              Refresh requests
            </Button>
          </>
        )}
        {read.error && read.data ? <DataNotice title="Could not refresh requests" description="Your loaded requests are still available. Refresh before sending another request." actionLabel="Refresh requests" onAction={() => void read.reload(true)} busy={read.busy} /> : null}
      </ReportPage>

    </>
  );
}
