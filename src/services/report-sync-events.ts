import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  classifyTicketStatusChangedPushData,
  type TicketStatusChangedPush,
} from "@/services/notification-navigation";
import {
  isIncomingReportStatusEventNewer,
  type ReportStatusEventMarker,
} from "@/services/report-sync-ordering";
import { getAuthTokenRevision } from "@/services/api";
import {
  complaintReportsNeedRevalidation,
  fetchComplaintReportDetail,
  markComplaintReportsForRevalidation,
  projectComplaintReportStatus,
} from "@/services/reports";

export type ReportStatusPushScope = {
  authorizedServiceAccountIds?: readonly string[];
  accessRevision?: number;
};

function warnDev(message: string, error?: unknown): void {
  if (typeof __DEV__ !== "undefined" && __DEV__) {
    console.warn(message, error);
  }
}

export function clearReportStatusMarkers(): void {
  markerMemory.clear();
  markerOperations.clear();
}

export type ReportStatusChangedEvent = TicketStatusChangedPush & {
  userId: string;
};

type ReportStatusChangedListener = (event: ReportStatusChangedEvent) => void;
type ReportRevalidationListener = (userId: string) => void;

const markerPrefix = "report_status_event_markers_v1";
const markerMemory = new Map<string, Record<string, ReportStatusEventMarker>>();
const markerOperations = new Map<string, Promise<unknown>>();
const statusListeners = new Set<ReportStatusChangedListener>();
const revalidationListeners = new Set<ReportRevalidationListener>();

function markerKey(userId: string) {
  return `${markerPrefix}:${userId}`;
}

function serializeMarkerOperation<T>(
  userId: string,
  operation: () => Promise<T>,
): Promise<T> {
  const previous = markerOperations.get(userId) ?? Promise.resolve();
  const result = previous.then(operation, operation);
  markerOperations.set(
    userId,
    result.then(
      () => undefined,
      () => undefined,
    ),
  );
  return result;
}

async function readMarkers(
  userId: string,
): Promise<Record<string, ReportStatusEventMarker>> {
  const inMemory = markerMemory.get(userId);
  if (inMemory) return { ...inMemory };

  try {
    const raw = await AsyncStorage.getItem(markerKey(userId));
    if (!raw) {
      markerMemory.set(userId, {});
      return {};
    }

    const parsed = JSON.parse(raw) as Record<string, ReportStatusEventMarker>;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      markerMemory.set(userId, {});
      return {};
    }

    markerMemory.set(userId, parsed);
    return { ...parsed };
  } catch (error) {
    warnDev("Failed to read report status event ordering", error);
    const fallback = markerMemory.get(userId) ?? {};
    return { ...fallback };
  }
}

export function subscribeReportStatusChanged(
  listener: ReportStatusChangedListener,
) {
  statusListeners.add(listener);
  return () => statusListeners.delete(listener);
}

export function subscribeReportRevalidationRequested(
  listener: ReportRevalidationListener,
) {
  revalidationListeners.add(listener);
  return () => revalidationListeners.delete(listener);
}

export function requestReportRevalidation(userId: string): void {
  if (!userId) return;
  markComplaintReportsForRevalidation(userId);
  revalidationListeners.forEach((listener) => listener(userId));
}

export async function handleReportStatusPush(
  data: unknown,
  userId: string,
  scope?: ReportStatusPushScope,
): Promise<boolean> {
  if (!userId) return false;
  const classification = classifyTicketStatusChangedPushData(data);
  if (classification.kind === "unsupported") {
    requestReportRevalidation(userId);
    return true;
  }
  if (classification.kind !== "valid") return false;
  const event = classification.event;
  const startTokenRevision = getAuthTokenRevision();

  return serializeMarkerOperation(userId, async () => {
    if (getAuthTokenRevision() !== startTokenRevision) return false;
    const markers = await readMarkers(userId);
    const current = markers[event.ticketId] ?? null;
    if (!isIncomingReportStatusEventNewer(current, event)) return false;

    const nextMarker: ReportStatusEventMarker = {
      changedAt: event.changedAt,
      ...(event.revision === undefined ? {} : { revision: event.revision }),
    };
    const nextMarkers = {
      ...markers,
      [event.ticketId]: nextMarker,
    };
    markerMemory.set(userId, nextMarkers);

    const accepted = { ...event, userId } satisfies ReportStatusChangedEvent;

    // Immediately update mounted report screens.
    statusListeners.forEach((listener) => listener(accepted));

    // Persist ordering metadata without blocking the visible UI update.
    void AsyncStorage.setItem(
      markerKey(userId),
      JSON.stringify(nextMarkers),
    ).catch((error) => {
      warnDev("Failed to persist report status event ordering", error);
    });

    // Cross-check push-supplied account metadata against the active authorized
    // scope so an untrusted payload cannot target another account's cache key.
    const rawData = data && typeof data === "object" ? (data as Record<string, unknown>) : {};
    const rawServiceAccountId = typeof rawData.serviceAccountId === "string" && rawData.serviceAccountId.trim()
      ? rawData.serviceAccountId.trim()
      : undefined;
    const rawAccessRevision = typeof rawData.accessRevision === "number" && Number.isFinite(rawData.accessRevision)
      ? rawData.accessRevision
      : typeof rawData.accessRevision === "string" && rawData.accessRevision.trim() && Number.isFinite(Number(rawData.accessRevision))
        ? Number(rawData.accessRevision)
        : undefined;
    const serviceAccountId = rawServiceAccountId && (!scope?.authorizedServiceAccountIds || scope.authorizedServiceAccountIds.includes(rawServiceAccountId))
      ? rawServiceAccountId
      : undefined;
    const accessRevision = rawAccessRevision !== undefined && (scope?.accessRevision === undefined || rawAccessRevision === scope.accessRevision)
      ? rawAccessRevision
      : scope?.accessRevision;
    const cacheKeys = Array.from(new Set([
      userId,
      ...(accessRevision !== undefined || serviceAccountId
        ? [
            `${userId}:${accessRevision ?? 0}:${serviceAccountId || "all"}`,
            `${userId}:${accessRevision ?? 0}:all`,
          ]
        : []),
    ]));
    const detailOptions = serviceAccountId || accessRevision !== undefined
      ? { serviceAccountId, accessRevision }
      : undefined;
    void (async () => {
      if (getAuthTokenRevision() !== startTokenRevision) return;
      try {
        await Promise.all(
          cacheKeys.map((cacheKey) =>
            projectComplaintReportStatus({
              userId: cacheKey,
              ticketId: event.ticketId,
              status: event.status,
            }),
          ),
        );
      } catch (error) {
        warnDev("Failed to project report status into cache", error);
      }

      if (getAuthTokenRevision() !== startTokenRevision) return;
      try {
        const detail = detailOptions
          ? await fetchComplaintReportDetail(event.ticketId, detailOptions)
          : await fetchComplaintReportDetail(event.ticketId);

        if (getAuthTokenRevision() !== startTokenRevision) return;

        // A newer push may have arrived while the API request was running.
        // Do not allow this older request to overwrite the newer event.
        const latestMarker = markerMemory.get(userId)?.[event.ticketId];

        if (
          !latestMarker ||
          latestMarker.changedAt !== nextMarker.changedAt ||
          latestMarker.revision !== nextMarker.revision
        ) {
          return;
        }

        const authoritativeStatus = detail.status;
        if (!authoritativeStatus) {
          cacheKeys.forEach((cacheKey) => markComplaintReportsForRevalidation(cacheKey));
          return;
        }

        // Correct the cache from the authoritative server response.
        await Promise.all(
          cacheKeys.map((cacheKey) =>
            projectComplaintReportStatus({
              userId: cacheKey,
              ticketId: event.ticketId,
              status: authoritativeStatus,
            }),
          ),
        );

        if (getAuthTokenRevision() !== startTokenRevision) return;

        // Usually the push status and API status will match.
        // Only publish again when the server returned something different.
        if (authoritativeStatus !== event.status) {
          statusListeners.forEach((listener) =>
            listener({
              ...accepted,
              status: authoritativeStatus,
            }),
          );
        }
      } catch (error) {
        if (getAuthTokenRevision() !== startTokenRevision) return;
        // Do not immediately fetch the entire report list.
        // Mark it stale so resume/reconnect/manual refresh can recover.
        cacheKeys.forEach((cacheKey) => markComplaintReportsForRevalidation(cacheKey));
        warnDev("Failed to revalidate report after status push", error);
      }
    })();

    return true;
  });
}

export function hasPendingReportRevalidation(userId: string) {
  return complaintReportsNeedRevalidation(userId);
}
