import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Device from "expo-device";
import { Platform } from "react-native";

import { apiRequest, ApiRequestError } from "@/services/api";
import { createUuidV4 } from "@/utils/uuid";

export type NotificationFeeder = {
  readonly id: string;
  readonly name: string;
};

export type NotificationPreferences = {
  readonly receivePushNotifications: boolean;
  readonly receiveAdvisories: boolean;
};

export type NotificationSettings = {
  readonly coverageMode?: "account_locations";
  readonly accountCoverage?: {
    readonly serviceAccountId: string;
    readonly barangayPsgc: string | null;
    readonly feeders: NotificationFeeder[];
  }[];
  readonly preferences: NotificationPreferences;
};

export type NotificationSettingsResult = NotificationSettings & {
  readonly isStale?: boolean;
};

export type SaveNotificationSettingsInput = {
  readonly receivePushNotifications: boolean;
  readonly receiveAdvisories: boolean;
};

export type NotificationSettingsCacheScope = {
  readonly identityUserId: string;
  readonly accessRevision: number;
};

type NotificationSettingsCache = {
  readonly fetchedAt: number;
  readonly value: NotificationSettings;
};

const cachePrefix = "notification_settings_cache_v1";
const cacheTtlMs = 24 * 60 * 60 * 1000;
const installationIdKey = "aleconnect_installation_id_v1";

async function getAnonymousDeviceId(): Promise<string> {
  if (Device.osInternalBuildId) return Device.osInternalBuildId;
  try {
    const existing = await AsyncStorage.getItem(installationIdKey);
    if (existing) return existing;
    const generated = createUuidV4();
    await AsyncStorage.setItem(installationIdKey, generated);
    return generated;
  } catch {
    return createUuidV4();
  }
}

function resolveKey(userId: string, scope?: NotificationSettingsCacheScope) {
  return scope ? `${scope.identityUserId}:${scope.accessRevision}` : userId;
}

function cacheKey(userId: string) {
  return `${cachePrefix}:${userId}`;
}

async function readCache(userId: string) {
  const raw = await AsyncStorage.getItem(cacheKey(userId));
  if (!raw) return null;

  try {
    const cached = JSON.parse(raw) as Partial<NotificationSettingsCache>;
    if (!cached?.value) return null;
    if (Number.isFinite(cached.fetchedAt) && (Number(cached.fetchedAt) > Date.now() || Date.now() - Number(cached.fetchedAt) > cacheTtlMs)) {
      if (typeof AsyncStorage.removeItem === "function") {
        await AsyncStorage.removeItem(cacheKey(userId)).catch(() => undefined);
      }
      return null;
    }
    return cached.value;
  } catch {
    return null;
  }
}

async function writeCache(userId: string, value: NotificationSettings) {
  const cached: NotificationSettingsCache = {
    fetchedAt: Date.now(),
    value,
  };

  await AsyncStorage.setItem(cacheKey(userId), JSON.stringify(cached));
}

export async function clearNotificationSettingsCache(userId: string, scope?: NotificationSettingsCacheScope) {
  if (typeof AsyncStorage.removeItem === "function") {
    await AsyncStorage.removeItem(cacheKey(resolveKey(userId, scope))).catch(() => undefined);
  }
}

export async function readCachedNotificationSettings(
  userId: string,
  scope?: NotificationSettingsCacheScope,
): Promise<NotificationSettingsResult | null> {
  const key = resolveKey(userId, scope);
  const cached = await readCache(key);
  return cached ? { ...cached, isStale: true } : null;
}

export async function fetchNotificationSettings(
  userId: string,
  scope?: NotificationSettingsCacheScope,
): Promise<NotificationSettingsResult> {
  const key = resolveKey(userId, scope);
  try {
    const response = await apiRequest<NotificationSettings>("/api/mobile/push-notifications");
    await writeCache(key, response);
    return { ...response, isStale: false };
  } catch (error) {
    if (error instanceof ApiRequestError && (error.status === 401 || error.status === 403 || error.status === 409)) {
      await clearNotificationSettingsCache(key);
      throw error;
    }
    const cached = await readCachedNotificationSettings(key);
    if (cached) return cached;
    throw error;
  }
}

export async function saveNotificationSettings(
  userId: string,
  input: SaveNotificationSettingsInput,
  scope?: NotificationSettingsCacheScope,
): Promise<NotificationSettingsResult> {
  const key = resolveKey(userId, scope);
  try {
    const response = await apiRequest<NotificationSettings>("/api/mobile/push-notifications", {
      method: "POST",
      body: JSON.stringify(input),
    });
    await writeCache(key, response);
    return { ...response, isStale: false };
  } catch (error) {
    if (error instanceof ApiRequestError && (error.status === 401 || error.status === 403 || error.status === 409)) {
      await clearNotificationSettingsCache(key);
    }
    throw error;
  }
}

export async function registerDevicePushToken(expoPushToken: string, authToken?: string) {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return null;

  const deviceId = await getAnonymousDeviceId();
  return apiRequest<{ ok: boolean }>("/api/mobile/push-notifications", {
    method: "POST",
    body: JSON.stringify({
      kind: "token",
      expoPushToken,
      platform: Platform.OS,
      deviceId,
    }),
  }, { authToken });
}
