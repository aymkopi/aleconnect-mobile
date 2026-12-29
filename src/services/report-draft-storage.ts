import AsyncStorage from "@react-native-async-storage/async-storage";

export type SavedReportDraft = {
  readonly categoryId?: string;
  readonly typeId?: string;
  readonly categoryDescription?: string;
  readonly typeDescription?: string;
  readonly desiredAction?: string;
  readonly purok?: string;
  readonly landmark?: string;
  readonly municipalityCode?: string;
  readonly barangayPsgc?: string;
  readonly latitude?: number;
  readonly longitude?: number;
  readonly locationVerified?: boolean;
  readonly serviceRequestKind?: string;
  readonly requestedServiceDate?: string;
  readonly savedAt: string;
};

const DRAFT_PREFIX = "report_autosave_draft_v1:";
const DRAFT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function reportDraftStorageKey(identityUserId: string, serviceAccountId: string): string {
  return `${DRAFT_PREFIX}${identityUserId}:${serviceAccountId}`;
}

export async function saveReportDraft(
  identityUserId: string,
  serviceAccountId: string,
  draft: Omit<SavedReportDraft, "savedAt">,
): Promise<void> {
  const key = reportDraftStorageKey(identityUserId, serviceAccountId);
  const payload: SavedReportDraft = { ...draft, savedAt: new Date().toISOString() };
  await AsyncStorage.setItem(key, JSON.stringify(payload));
}

export async function loadReportDraft(
  identityUserId: string,
  serviceAccountId: string,
  nowMs = Date.now(),
): Promise<SavedReportDraft | null> {
  const key = reportDraftStorageKey(identityUserId, serviceAccountId);
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as SavedReportDraft;
    const savedMs = Date.parse(parsed.savedAt);
    if (!Number.isFinite(savedMs) || nowMs - savedMs > DRAFT_MAX_AGE_MS) {
      await AsyncStorage.removeItem(key).catch(() => undefined);
      return null;
    }
    return parsed;
  } catch {
    await AsyncStorage.removeItem(key).catch(() => undefined);
    return null;
  }
}

export async function clearReportDraft(identityUserId: string, serviceAccountId: string): Promise<void> {
  await AsyncStorage.removeItem(reportDraftStorageKey(identityUserId, serviceAccountId)).catch(() => undefined);
}
