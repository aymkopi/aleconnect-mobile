import AsyncStorage from "@react-native-async-storage/async-storage";
import { assertServiceRequestReceipt, normalizeServiceRequestKinds, type ServiceRequestInput } from "@/features/services/service-request-contract";

import {
  filterConsumerReportMeta,
  normalizeReportListItem,
  parseReportDetailResponse,
  preserveKnownConsumerReportStatuses,
  isSupportedConsumerStatusModelVersion,
  type ComplaintMeta,
  type Report,
  type ReportDetail,
} from "@/features/reports/data";
import { parseConsumerTicketStatus, type ConsumerTicketStatus } from "@/features/reports/status";
import {
  ApiRequestError,
  apiRequest,
  createApiRequestId,
} from "@/services/api";
import { createPromiseRegistry } from "@/utils/async-coordination";
import { claimRefresh } from "@/utils/refresh-cooldown";
import { requestPhaseFailureMessage } from "@/utils/report-transport";

export type EvidenceUpload = {
  key: string;
  uploadUrl: string;
};

const complaintMetaCacheKey = "complaint_meta_cache_v3";
const complaintMetaCacheTtlMs = 90 * 24 * 60 * 60 * 1000;
const complaintReportsCacheTtlMs = 60 * 1000;
const complaintReportsStaleTtlMs = 90 * 24 * 60 * 60 * 1000;

let complaintMetaMemoryCache: ComplaintMetaCache | null = null;
let complaintMetaRequest: Promise<ComplaintMeta> | null = null;
let complaintReportsMemoryCache: {
  fetchedAt: number;
  userId: string;
  value: ComplaintReportPage;
} | null = null;
const complaintReportRequests = createPromiseRegistry<
  string,
  ComplaintReportPage
>();
const complaintReportRevalidationUsers = new Set<string>();

let complaintReportsCacheGeneration = 0;

export type ComplaintReportSort = "newest" | "oldest" | "updated" | "status";

export type ComplaintReportPage = {
  reports: Report[];
  nextCursor: string | null;
  statusModelVersion?: number;
  isStale?: boolean;
};

export type ReportStatusProjection = {
  userId: string;
  ticketId: string;
  status: ConsumerTicketStatus;
};

type ComplaintMetaCache = {
  fetchedAt: number;
  value: ComplaintMeta;
};

type StoredComplaintReportPage = {
  fetchedAt: number;
  value: ComplaintReportPage;
};

function complaintReportStorageKey(userId: string) {
  return `report_list_cache_v2:${userId}`;
}

function normalizeStoredComplaintReportPage(
  value: ComplaintReportPage,
): ComplaintReportPage {
  return {
    ...value,
    reports: value.reports.map(normalizeReportListItem),
  };
}

function patchReportPageStatus(
  page: ComplaintReportPage,
  projection: ReportStatusProjection,
) {
  let changed = false;
  const reports = page.reports.map((report) => {
    if (
      report.id !== projection.ticketId ||
      (report.status === projection.status && !report.statusChangedAt && !report.updatedAt)
    ) {
      return report;
    }
    changed = true;
    // A push changes the status before its authoritative history date is fetched.
    return { ...report, status: projection.status, statusChangedAt: null, updatedAt: null };
  });
  return {
    changed,
    page: changed ? { ...page, reports } : page,
  };
}

async function readStoredComplaintReportPage(
  userId: string,
  allowStale: boolean,
): Promise<ComplaintReportPage | null> {
  const raw = await AsyncStorage.getItem(complaintReportStorageKey(userId));
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as StoredComplaintReportPage;
    const age = Date.now() - parsed.fetchedAt;
    if (
      age >
      (allowStale ? complaintReportsStaleTtlMs : complaintReportsCacheTtlMs)
    ) {
      return null;
    }

    const value = normalizeStoredComplaintReportPage(parsed.value);
    complaintReportsMemoryCache = {
      fetchedAt: parsed.fetchedAt,
      userId,
      value,
    };
    return {
      ...value,
      isStale:
        complaintReportRevalidationUsers.has(userId) ||
        (allowStale && age > complaintReportsCacheTtlMs),
    };
  } catch {
    return null;
  }
}

async function readComplaintMetaCache(
  allowStale = false,
): Promise<ComplaintMeta | null> {
  if (
    complaintMetaMemoryCache &&
    Date.now() - complaintMetaMemoryCache.fetchedAt <= complaintMetaCacheTtlMs
  ) {
    const value = filterConsumerReportMeta(complaintMetaMemoryCache.value);
    return { ...value, serviceRequestKinds: normalizeServiceRequestKinds(value.serviceRequestKinds, value.types) };
  }

  const raw = await AsyncStorage.getItem(complaintMetaCacheKey);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as ComplaintMetaCache;
    if (
      !allowStale &&
      Date.now() - parsed.fetchedAt > complaintMetaCacheTtlMs
    ) {
      return null;
    }

    complaintMetaMemoryCache = parsed;
    const filtered = filterConsumerReportMeta(parsed.value);
    return { ...filtered, serviceRequestKinds: normalizeServiceRequestKinds(filtered.serviceRequestKinds, filtered.types) };
  } catch {
    return null;
  }
}

async function writeComplaintMetaCache(value: ComplaintMeta): Promise<void> {
  complaintMetaMemoryCache = { fetchedAt: Date.now(), value };
  await AsyncStorage.setItem(
    complaintMetaCacheKey,
    JSON.stringify(complaintMetaMemoryCache satisfies ComplaintMetaCache),
  );
}

export function markComplaintReportsForRevalidation(userId: string): void {
  if (userId) complaintReportRevalidationUsers.add(userId);
}

export function complaintReportsNeedRevalidation(userId: string): boolean {
  return Boolean(userId) && complaintReportRevalidationUsers.has(userId);
}

export async function projectComplaintReportStatus(
  projection: ReportStatusProjection,
): Promise<boolean> {
  const status = parseConsumerTicketStatus(projection.status);
  if (!projection.userId || !projection.ticketId || !status) {
    return false;
  }
  projection = { ...projection, status };

  let changed = false;
  if (complaintReportsMemoryCache?.userId === projection.userId) {
    const patched = patchReportPageStatus(
      complaintReportsMemoryCache.value,
      projection,
    );
    if (patched.changed) {
      complaintReportsMemoryCache = {
        ...complaintReportsMemoryCache,
        value: patched.page,
      };
      changed = true;
    }
  }

  const storageKey = complaintReportStorageKey(projection.userId);
  const raw = await AsyncStorage.getItem(storageKey);
  if (!raw) return changed;

  try {
    const parsed = JSON.parse(raw) as StoredComplaintReportPage;
    const page = normalizeStoredComplaintReportPage(parsed.value);
    const patched = patchReportPageStatus(page, projection);
    if (!patched.changed) return changed;

    await AsyncStorage.setItem(
      storageKey,
      JSON.stringify({
        fetchedAt: parsed.fetchedAt,
        value: patched.page,
      }),
    );
    return true;
  } catch {
    return changed;
  }
}

export async function clearComplaintMetaCache(): Promise<void> {
  complaintMetaMemoryCache = null;
  await AsyncStorage.removeItem(complaintMetaCacheKey);
}

export function clearAllComplaintMemoryCaches(): void {
  complaintReportsCacheGeneration += 1;
  complaintReportsMemoryCache = null;
  complaintMetaMemoryCache = null;
  complaintReportRevalidationUsers.clear();
  complaintReportRequests.clear();
}

export async function clearComplaintCache(userId?: string): Promise<void> {
  complaintReportsCacheGeneration += 1;
  complaintReportsMemoryCache = null;
  complaintReportRequests.clear();

  if (userId) {
    complaintReportRevalidationUsers.delete(userId);
    await AsyncStorage.removeItem(complaintReportStorageKey(userId));
  }

  await clearComplaintMetaCache();
}

export async function clearReportListCache(userId: string): Promise<void> {
  complaintReportsCacheGeneration += 1;

  if (complaintReportsMemoryCache && (complaintReportsMemoryCache.userId === userId ||
    complaintReportsMemoryCache.userId.startsWith(userId + ":"))) {
    complaintReportsMemoryCache = null;
  }

  complaintReportRevalidationUsers.delete(userId);
  complaintReportRequests.clear();

  const keys = (await AsyncStorage.getAllKeys()).filter((key) =>
    key === complaintReportStorageKey(userId) || key.startsWith(`${complaintReportStorageKey(userId)}:`),
  );
  if (keys.length) await AsyncStorage.multiRemove(keys);
}

export async function fetchComplaintMeta(options?: {
  force?: boolean;
}): Promise<ComplaintMeta> {
  const force = Boolean(options?.force) && claimRefresh("complaint-meta");
  if (!force) {
    const cached = await readComplaintMetaCache();
    if (cached) {
      return cached;
    }
  }

  if (complaintMetaRequest) {
    return complaintMetaRequest;
  }

  complaintMetaRequest = apiRequest<ComplaintMeta>(
    "/api/mobile/complaints/meta",
    {},
    { phase: "metadata", timeoutMs: 15_000 },
  )
    .then(async (meta) => {
      meta = filterConsumerReportMeta({ ...meta, serviceRequestKinds: normalizeServiceRequestKinds(meta.serviceRequestKinds, meta.types) });
      await writeComplaintMetaCache(meta);
      return meta;
    })
    .catch(async (error) => {
      const cached = await readComplaintMetaCache(true);
      if (cached) return cached;
      throw error;
    })
    .finally(() => {
      complaintMetaRequest = null;
    });

  return complaintMetaRequest;
}

export async function fetchComplaintReportPage(options?: {
  force?: boolean;
  revalidate?: boolean;
  userId?: string;
  identityUserId?: string;
  accessRevision?: number;
  serviceAccountId?: string | null;
  cursor?: string | null;
  query?: string;
  categoryId?: string;
  sort?: ComplaintReportSort;
  limit?: number;
}): Promise<ComplaintReportPage> {
  const identityUserId = options?.identityUserId ?? options?.userId ?? "";
  const accessRevision = options?.accessRevision ?? 0;
  const serviceAccountId = options?.serviceAccountId?.trim() ?? "";
  // The legacy key remains stable for a sole account; unified identities are
  // isolated by principal, authorization revision, and the selected account.
  const userId = accessRevision || serviceAccountId || options?.identityUserId
    ? `${identityUserId}:${accessRevision}:${serviceAccountId || "all"}`
    : identityUserId;
  const cursor = options?.cursor ?? null;
  const query = options?.query?.trim() ?? "";
  const categoryId =
    options?.categoryId && options.categoryId !== "all"
      ? options.categoryId
      : "";
  const sort = options?.sort ?? "newest";
  const limit = Math.min(Math.max(options?.limit ?? 25, 1), 50);
  const isDefaultPage =
    !cursor && !query && !categoryId && sort === "newest" && limit === 25;
  const revalidate = Boolean(options?.revalidate);
  const force =
    Boolean(options?.force) &&
    claimRefresh(`reports:${userId}:${query}:${categoryId}:${sort}`);
  const needsRevalidation =
    Boolean(userId) && complaintReportRevalidationUsers.has(userId);

  if (
    !force &&
    !revalidate &&
    isDefaultPage &&
    userId &&
    complaintReportsMemoryCache &&
    complaintReportsMemoryCache.userId === userId &&
    Date.now() - complaintReportsMemoryCache.fetchedAt <=
      complaintReportsCacheTtlMs
  ) {
    return needsRevalidation
      ? { ...complaintReportsMemoryCache.value, isStale: true }
      : complaintReportsMemoryCache.value;
  }

  if (!force && !revalidate && isDefaultPage && userId) {
    const stored = await readStoredComplaintReportPage(userId, false);
    if (stored) return stored;
  }

  let statusPreservationBaseline = complaintReportsMemoryCache?.userId === userId
    ? complaintReportsMemoryCache.value
    : null;
  if (!statusPreservationBaseline && isDefaultPage && userId) {
    statusPreservationBaseline = await readStoredComplaintReportPage(userId, true);
  }

  const params = new URLSearchParams({
    limit: String(limit),
    sort,
  });
  if (cursor) params.set("cursor", cursor);
  if (query) params.set("query", query);
  if (categoryId) params.set("categoryId", categoryId);
  if (serviceAccountId) params.set("serviceAccountId", serviceAccountId);
  if (accessRevision) params.set("accessRevision", String(accessRevision));
  const requestKey = JSON.stringify({
    userId,
    cursor,
    query,
    categoryId,
    sort,
    limit,
    accessRevision,
    serviceAccountId,
  });
  const requestCacheGeneration = complaintReportsCacheGeneration;

  return complaintReportRequests.run(requestKey, () =>
    apiRequest<ComplaintReportPage>(
      `/api/mobile/complaints?${params.toString()}`,
      {
        cache: "no-store",
      },
    )
      .then(async (response) => {
        const supportsStatusModel = isSupportedConsumerStatusModelVersion(
          response.statusModelVersion,
        );
        const normalizedReports = response.reports.map((report) =>
          normalizeReportListItem(
            supportsStatusModel ? report : { ...report, status: null },
          ),
        );
        const statusProjection = preserveKnownConsumerReportStatuses(
          normalizedReports,
          statusPreservationBaseline?.reports ?? [],
        );
        const hasUnsupportedStatus =
          !supportsStatusModel || statusProjection.hasUnsupportedStatus;
        const normalizedResponse: ComplaintReportPage = {
          ...response,
          reports: statusProjection.reports,
          statusModelVersion:
            supportsStatusModel && response.statusModelVersion === 1 ? 1 : undefined,
          ...(hasUnsupportedStatus ? { isStale: true } : {}),
        };

        const isCurrentGeneration =
          requestCacheGeneration === complaintReportsCacheGeneration;

        // A report mutation invalidated this request while it
        // was in flight. Never allow the old response to rebuild
        // the fresh report-list cache or clear the pending
        // revalidation marker.
        if (!isCurrentGeneration) {
          return {
            ...normalizedResponse,
            isStale: true,
          };
        }

        if (isDefaultPage) {
          complaintReportsMemoryCache = {
            fetchedAt: Date.now(),
            userId,
            value: normalizedResponse,
          };

          if (userId) {
            if (hasUnsupportedStatus) {
              complaintReportRevalidationUsers.add(userId);
            } else {
              complaintReportRevalidationUsers.delete(userId);
            }
          }
        }

        if (userId && isDefaultPage && complaintReportsMemoryCache) {
          await AsyncStorage.setItem(
            complaintReportStorageKey(userId),
            JSON.stringify({
              fetchedAt: complaintReportsMemoryCache.fetchedAt,
              value: normalizedResponse,
            }),
          );
        }

        return normalizedResponse;
      })
      .catch(async (error) => {
        const failure = error as { status?: number; code?: string } | null;
        if ([401, 403, 409].includes(failure?.status ?? 0) || ["ACCOUNT_NOT_ACCESSIBLE", "STALE_ACCESS_REVISION"].includes(failure?.code ?? "")) {
          if (userId) await clearReportListCache(userId);
          throw error;
        }
        if (userId && isDefaultPage) {
          const stored = await readStoredComplaintReportPage(userId, true);
          if (stored) return { ...stored, isStale: true };
        }
        throw error;
      }),
  );
}

export async function fetchComplaintReportDetail(
  id: string,
  options?: { refreshEvidence?: boolean; serviceAccountId?: string | null; accessRevision?: number | null; statusRevalidationAttempted?: boolean },
): Promise<ReportDetail> {
  const params = new URLSearchParams();
  if (options?.refreshEvidence) params.set("refreshEvidence", "1");
  if (options?.serviceAccountId) params.set("serviceAccountId", options.serviceAccountId);
  if (options?.accessRevision !== undefined && options.accessRevision !== null) params.set("accessRevision", String(options.accessRevision));
  const query = params.size ? `?${params.toString()}` : "";
  const report = await apiRequest<unknown>(
    `/api/mobile/complaints/${encodeURIComponent(id)}${query}`,
    {},
    { phase: "refresh", timeoutMs: 15_000 },
  ).then(parseReportDetailResponse);
  if (report.status || options?.statusRevalidationAttempted) return report;
  try {
    return await fetchComplaintReportDetail(id, {
      ...options,
      statusRevalidationAttempted: true,
    });
  } catch {
    return report;
  }
}

export async function createEvidenceUploads(
  count: number,
  scope?: { serviceAccountId?: string | null; accessRevision?: number | null },
  authToken?: string | null,
) {
  return apiRequest<{ draftId: string; uploads: EvidenceUpload[] }>(
    "/api/mobile/complaints/evidence-upload",
    {
      method: "POST",
      body: JSON.stringify({ count, ...(scope?.serviceAccountId ? { serviceAccountId: scope.serviceAccountId, accessRevision: scope.accessRevision } : {}) }),
    },
    { authToken, phase: "metadata", timeoutMs: 15_000 },
  );
}

export async function uploadEvidenceToR2(
  uploadUrl: string,
  imageBytes: ArrayBuffer,
) {
  const requestId = createApiRequestId();
  const controller = new AbortController();
  let didTimeout = false;
  const timeout = setTimeout(() => {
    didTimeout = true;
    controller.abort();
  }, 30_000);
  let response: Response;
  try {
    response = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "content-type": "image/webp" },
      body: imageBytes,
      signal: controller.signal,
    });
  } catch {
    throw new ApiRequestError(
      requestPhaseFailureMessage(
        "evidence upload",
        didTimeout ? "timeout" : "network",
      ),
      undefined,
      requestId,
      "evidence upload",
      true,
    );
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    throw new ApiRequestError(
      response.status >= 500
        ? requestPhaseFailureMessage("evidence upload", "network")
        : "Evidence upload was rejected; your report is still here. Retry upload.",
      response.status,
      requestId,
      "evidence upload",
      response.status >= 500,
    );
  }
}

export type SubmitComplaintInput = {
  idempotencyKey: string;
  draftIds: string[];
  typeId: string;
  accountNumber: string;
  barangayPsgc: string;
  purok: string;
  landmark: string;
  actionDesired: string;
  imageKeys: string[];
  latitude: number | null;
  longitude: number | null;
  serviceAccountId?: string;
  accessRevision?: number;
  categoryDescription?: string | null;
  typeDescription?: string | null;
  currentRegisteredName?: string | null;
  requestedRegisteredName?: string | null;
  reportDetails?: {
    serviceRequest?: ServiceRequestInput;
    version: 1;
    categoryDescription: string | null;
    typeDescription: string | null;
    kwhmTransfer: {
      currentRegisteredName: string;
      requestedRegisteredName: string;
    } | null;
  };
};

export async function submitComplaint(
  input: SubmitComplaintInput,
  authToken?: string | null,
) {
  const response = await apiRequest<{ ticketId: string; ticketNumber: string }>(
    "/api/mobile/complaints",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
    {
      authToken,
      phase: "final submit",
      timeoutMs: 30_000,
      idempotent: true,
    },
  );
  if (typeof response?.ticketId !== 'string' || !response.ticketId.trim() || typeof response.ticketNumber !== 'string' || !response.ticketNumber.trim()) {
    throw new ApiRequestError('Couldn’t confirm submission. Try again.', 409, undefined, 'final submit', false, 'REPORT_RECEIPT_MISMATCH');
  }
  try { assertServiceRequestReceipt(input.reportDetails?.serviceRequest, response); }
  catch (error) { throw new ApiRequestError(error instanceof Error ? error.message : "Service-request receipt is incomplete.", 409, undefined, "final submit", false, "SERVICE_REQUEST_RECEIPT_MISMATCH"); }
  complaintReportsMemoryCache = null;
  return response;
}
