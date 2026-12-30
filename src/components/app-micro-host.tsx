import { useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";
import { usePathname, useRouter } from "expo-router";
import {
  AlertTriangle,
  CheckCircle2,
  CloudOff,
  Download,
  Pause,
  Play,
  Upload,
} from "lucide-react-native";
import { Micro } from "@/components/panelui/micro";
import { Spinner } from "@/components/panelui/spinner";
import { useReportQueue } from "@/context/report-queue-context";
import { useVisualPreview } from "@/context/visual-preview-context";
import { useAuthSession } from "@/hooks/use-auth-session";
import { useAppColors } from "@/hooks/use-app-colors";
import { offlineMaps } from "@/services/offline-map-native";
import type { OfflineMapState } from "@/services/offline-maps";

/**
 * Global floating status pill host (PanelUI Micro).
 *
 * Uses `placement="top"` matching PanelUI's default Micro placement.
 */
type FixtureMicroStage = "sending" | "waiting" | "failed" | "received";

const FIXTURE_STAGE_ORDER: readonly FixtureMicroStage[] = [
  "sending",
  "waiting",
  "failed",
  "received",
];

export function AppMicroHost() {
  const pathname = usePathname();
  const router = useRouter();
  const { session } = useAuthSession();
  const { publicFixtures: fixtures } = useVisualPreview();
  const { items, pendingCount, isSyncing, sync } = useReportQueue();
  const [infoColor, successColor, warningColor, destructiveColor] = useAppColors([
    "primary",
    "success",
    "warning",
    "destructive",
  ]);
  const [expanded, setExpanded] = useState(false);
  const [fixtureStage, setFixtureStage] = useState<FixtureMicroStage>("sending");
  const [mapState, setMapState] = useState<OfflineMapState | null>(() => {
    if (Platform.OS === "web") return null;
    try {
      return offlineMaps().snapshot();
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (Platform.OS === "web") return;
    let active = true;
    try {
      const manager = offlineMaps();
      const unsub = manager.subscribe((next) => {
        if (active) setMapState(next);
      });
      return () => {
        active = false;
        unsub();
      };
    } catch {
      return undefined;
    }
  }, []);

  const isOnQueueScreen = pathname?.startsWith("/reports/queue") ?? false;

  const failedItems = useMemo(
    () => items.filter((item) => item.status === "failed"),
    [items],
  );
  const waitingCount = pendingCount;
  const failedCount = failedItems.length;

  const showReportPill =
    Boolean(session) && !isOnQueueScreen && (isSyncing || waitingCount > 0);
  const showMapPill =
    !showReportPill &&
    Platform.OS !== "web" &&
    mapState !== null &&
    (mapState.state === "downloading" || mapState.state === "paused");
  const showFixturePill =
    !showReportPill && !showMapPill && fixtures && !isOnQueueScreen;

  if (!showReportPill && !showMapPill && !showFixturePill) {
    return null;
  }

  if (showFixturePill) {
    const nextStage = () => {
      const idx = FIXTURE_STAGE_ORDER.indexOf(fixtureStage);
      setFixtureStage(FIXTURE_STAGE_ORDER[(idx + 1) % FIXTURE_STAGE_ORDER.length]!);
    };
    const tone =
      fixtureStage === "sending"
        ? "info"
        : fixtureStage === "received"
          ? "success"
          : fixtureStage === "failed"
            ? "destructive"
            : "warning";
    const label =
      fixtureStage === "sending"
        ? "Sending report…"
        : fixtureStage === "received"
          ? "Report received"
          : fixtureStage === "failed"
            ? "Couldn’t send report"
            : "1 report waiting";
    const detail =
      fixtureStage === "sending"
        ? "68%"
        : fixtureStage === "received"
          ? "TK-2026-1043"
          : fixtureStage === "failed"
            ? "Retry"
            : "Saved";
    const icon =
      fixtureStage === "sending" ? (
        <Spinner size="sm" />
      ) : fixtureStage === "received" ? (
        <CheckCircle2 size={16} color={successColor} />
      ) : fixtureStage === "failed" ? (
        <AlertTriangle size={16} color={destructiveColor} />
      ) : (
        <CloudOff size={16} color={warningColor} />
      );
    const description =
      fixtureStage === "sending"
        ? "2 of 3 photos uploaded safely. Visual fixture — no live upload."
        : fixtureStage === "received"
          ? "Confirmed with ALECO. Visual fixture — sample ticket number."
          : fixtureStage === "failed"
            ? "Connection dropped before confirmation. Your report stays safely saved."
            : "Safely saved on this phone. We’ll send automatically when signal returns.";

    return (
      <Micro
        visible
        expanded={expanded}
        onExpandedChange={setExpanded}
        tone={tone}
        placement="top"
      >
        <Micro.Summary icon={icon} label={label} detail={detail} />
        <Micro.Content>
          {fixtureStage === "sending" ? (
            <Micro.Progress value={68} accessibilityLabel="Sample report upload progress" />
          ) : null}
          <Micro.Description>{description}</Micro.Description>
          <Micro.Actions>
            <Micro.Action
              variant="primary"
              collapse={false}
              onPress={nextStage}
            >
              {fixtureStage === "failed" ? "Retry now" : "Next state"}
            </Micro.Action>
            <Micro.Action
              variant="secondary"
              onPress={() => router.push("/reports/queue")}
            >
              View pending
            </Micro.Action>
          </Micro.Actions>
        </Micro.Content>
      </Micro>
    );
  }

  if (showReportPill) {
    const tone = isSyncing
      ? "info"
      : failedCount > 0
        ? "destructive"
        : "warning";
    const total = Math.max(1, items.length);
    const done = items.filter((item) => item.status === "submitted").length;
    const progress = isSyncing
      ? Math.max(12, Math.min(95, Math.round((done / total) * 100)))
      : 0;
    const label = isSyncing
      ? "Sending report…"
      : failedCount > 0
        ? failedCount === 1
          ? "Couldn’t send report"
          : `${failedCount} reports need retry`
        : waitingCount === 1
          ? "1 report waiting"
          : `${waitingCount} reports waiting`;
    const detail = isSyncing
      ? waitingCount > 0
        ? `${waitingCount} left`
        : undefined
      : failedCount > 0
        ? `${waitingCount} pending`
        : "Saved";
    const icon = isSyncing ? (
      <Spinner size="sm" />
    ) : failedCount > 0 ? (
      <AlertTriangle size={16} color={destructiveColor} />
    ) : (
      <CloudOff size={16} color={warningColor} />
    );
    const description = isSyncing
      ? "Your photos and report stay safely saved while we finish sending."
      : failedCount > 0
        ? failedItems[0]?.lastError ||
          "We couldn’t send yet. Tap Retry to try again now."
        : "Safely saved on this phone. We’ll send automatically when signal returns.";

    return (
      <Micro
        visible
        expanded={expanded}
        onExpandedChange={setExpanded}
        tone={tone}
        placement="top"
      >
        <Micro.Summary icon={icon} label={label} detail={detail} />
        <Micro.Content>
          {isSyncing ? (
            <Micro.Progress value={progress} accessibilityLabel="Report upload progress" />
          ) : null}
          <Micro.Description>{description}</Micro.Description>
          <Micro.Actions>
            {!isSyncing ? (
              <Micro.Action
                variant="primary"
                onPress={() => void sync(true)}
              >
                Retry now
              </Micro.Action>
            ) : null}
            <Micro.Action
              variant="secondary"
              onPress={() => router.push("/reports/queue")}
            >
              View pending
            </Micro.Action>
          </Micro.Actions>
        </Micro.Content>
      </Micro>
    );
  }

  const pct = Math.max(0, Math.min(100, Math.round(mapState?.percentage ?? 0)));
  const downloading = mapState?.state === "downloading";

  return (
    <Micro
      visible
      expanded={expanded}
      onExpandedChange={setExpanded}
      tone={downloading ? "info" : "warning"}
      placement="top"
    >
      <Micro.Summary
        icon={
          downloading ? (
            <Download size={16} color={infoColor} />
          ) : (
            <Upload size={16} color={warningColor} />
          )
        }
        label={downloading ? "Downloading Albay map" : "Map download paused"}
        detail={`${pct}%`}
      />
      <Micro.Content>
        <Micro.Progress value={pct} accessibilityLabel="Albay offline map download progress" />
        <Micro.Description>
          {downloading
            ? "Saving Albay map tiles for offline outage reporting."
            : "Connect to Wi-Fi or tap Resume to continue downloading."}
        </Micro.Description>
        <Micro.Actions>
          <Micro.Action
            variant="primary"
            startContent={
              downloading ? <Pause size={16} color={infoColor} /> : <Play size={16} color={warningColor} />
            }
            onPress={() => {
              try {
                const mgr = offlineMaps();
                if (downloading) void mgr.pause();
                else void mgr.start(false);
              } catch {
                // Native module unavailable
              }
            }}
          >
            {downloading ? "Pause" : "Resume"}
          </Micro.Action>
        </Micro.Actions>
      </Micro.Content>
    </Micro>
  );
}
