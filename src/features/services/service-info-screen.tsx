import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { fetchComplaintMeta } from "@/services/reports";
import { normalizeServiceRequestKinds, selectServiceRequest, type ServiceRequestKindMetadata } from "./service-request-contract";
import { useGuestAccess } from "@/context/guest-access-context";
import { ReportPage } from "@/features/reports/components/report-page";
import { Text } from "@/components/panelui/text";
import { Button } from "@/components/panelui/button";
import { Card } from "@/components/panelui/card";
import { openContact } from "@/features/hotlines/contact-card";
import { useLocale } from "@/i18n/locale-context";
import { ServiceRow } from "./service-row";
export function ServiceRequestsScreen() {
  const { t } = useLocale();
  const router = useRouter();
  const { openFeature } = useGuestAccess();
  return (
    <ReportPage
      title={t("services.requestService")}
      onBack={() =>
        router.canGoBack() ? router.back() : router.replace("/services")
      }
    >
      <Text
        weight="semibold"
        style={{
          fontFamily: "PlusJakartaSans_600SemiBold",
          fontSize: 22,
          lineHeight: 30,
        }}
      >
        {t("report.requestedAction")}
      </Text>
      <Text muted size="sm">
        Choose the service you need to see where to start.
      </Text>
      <ServiceRow
        title="Temporary lighting"
        description="Request temporary electrical service"
        icon="power"
        onPress={() => openFeature("/services/request/lighting")}
      />
      <ServiceRow
        title="Temporary disconnection"
        description="Arrange a temporary service interruption"
        icon="power"
        onPress={() => openFeature("/services/request/disconnection")}
      />
      <ServiceRow
        title="Meter and line concerns"
        description="Request help with your existing service"
        icon="power"
        onPress={() => openFeature("/reports/new", true)}
      />
      <ServiceRow
        title={t("services.connectionTitle")}
        description="Start a new electrical connection"
        icon="account"
        onPress={() => router.push("/services/connection")}
      />
      <Text muted size="sm">
        Service concerns use the report flow so you can describe the concern and
        track its progress.
      </Text>
      <Button variant="outline" onPress={() => router.push("/hotlines")}>
        {t("auth.contactAleco")}
      </Button>
    </ReportPage>
  );
}
export function ConnectionScreen() {
  const { t } = useLocale();
  const router = useRouter();
  return <ReportPage title={t("services.connectionTitle")} onBack={() => router.canGoBack() ? router.back() : router.replace("/services")}>
    <Text weight="semibold" size="lg">Start your new connection</Text>
    <Text muted size="sm">Read ALECO’s official steps, requirements and application forms before applying.</Text>
    <Button onPress={() => void openContact("https://web.alecoinc.com.ph/newconnection.html")}>{t("services.openWebsite")}</Button>
    <Text muted size="xs">Opens ALECO’s official website in your browser.</Text>
  </ReportPage>;
}
export function ServiceRequestScreen() {
  const { t } = useLocale();
  const router = useRouter(),
    { kind } = useLocalSearchParams<{ kind: string }>();
  const [service, setService] = useState<ServiceRequestKindMetadata | null>(null);
  const [loading, setLoading] = useState(true), [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- A changed service route must clear the previous catalog choice.
    setLoading(true); setError(""); setService(null);
    fetchComplaintMeta({ force: true }).then(meta => {
      if (active) setService(selectServiceRequest(normalizeServiceRequestKinds(meta.serviceRequestKinds, meta.types), kind));
    }).catch(() => { if (active) setError("Service details could not be loaded. You can still use the standard report form or contact ALECO."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [kind, retry]);
  const title =
    kind === "lighting"
      ? "Temporary lighting"
      : kind === "disconnection"
        ? "Temporary disconnection"
        : null;
  return (
    <ReportPage
      title={t("services.requestService")}
      onBack={() =>
        router.canGoBack()
          ? router.back()
          : router.replace("/services/requests")
      }
      footer={
        title ? (
          <>
            <Button disabled={loading} onPress={() => service ? router.push({ pathname: "/reports/new", params: { serviceRequest: service.kind } }) : router.push("/reports/new")}>
              {loading ? t("common.loading") : service ? t("services.requestService") : t("services.continueToReport")}
            </Button>
            <Button variant="outline" onPress={() => router.push("/hotlines")}>
              {t("auth.contactAleco")}
            </Button>
          </>
        ) : undefined
      }
    >
      <Text weight="semibold" size="lg">
        {title ?? "Service unavailable"}
      </Text>
      <Card className="p-3 gap-2">
        <Text size="sm">
          {title
            ? "Use the report flow to select this service, describe your request and confirm the service location."
            : "Return to Explore services to choose an available service."}
        </Text>
      </Card>
      {title ? (
        <>
          {error ? <><Text size="sm" className="text-destructive" accessibilityRole="alert">{error}</Text><Button variant="outline" onPress={() => setRetry(value => value + 1)}>{t("common.retry")}</Button></> : null}
          {service?.requirements.map(label => <Text key={label} size="sm">• {label}</Text>)}
          <Text muted size="sm">
            ALECO will review the request using the same fields as a report. A requested date is a preference; consumer services confirms the schedule separately.
          </Text>
        </>
      ) : null}
    </ReportPage>
  );
}
