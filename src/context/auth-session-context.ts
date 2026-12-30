import type { PropsWithChildren } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { clearConsumerAccountCache } from "@/services/consumer-account-cache";
import { clearConsumerProfileCaches } from "@/hooks/use-consumer-profile";
import { clearAllComplaintMemoryCaches } from "@/services/reports";
import { clearConsumerUpdateHeadsMemory } from "@/services/consumer-updates-cache";
import { clearReportStatusMarkers } from "@/services/report-sync-events";
import { clearPendingNotificationResponse, setPushNotificationScope } from "@/services/push-notifications";
import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  ApiRequestError,
  apiRequest,
  clearAuthToken,
  getAuthToken,
  getAuthTokenRevision,
  subscribeAuthInvalidated,
  type AuthSession,
} from "@/services/api";

export type AuthSessionContextValue = {
  readonly session: AuthSession | null;
  readonly isLoading: boolean;
  readonly refreshSession: (options?: {
    forceNetwork?: boolean;
  }) => Promise<AuthSession | null>;
  readonly signOut: () => Promise<void>;
};

const AuthSessionContext = createContext<AuthSessionContextValue | null>(null);
const authSessionCacheKey = "auth_session_cache_v1";
const authSessionCacheTtlMs = 30 * 24 * 60 * 60 * 1000;

type AuthSessionCache = {
  fetchedAt: number;
  value: AuthSession;
};

async function readCachedSession(): Promise<AuthSession | null> {
  const raw = await AsyncStorage.getItem(authSessionCacheKey);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as AuthSessionCache;
    const expiresAt = new Date(parsed.value?.session?.expiresAt).getTime();
    if (!Number.isFinite(parsed.fetchedAt) || parsed.fetchedAt > Date.now() ||
      Date.now() - parsed.fetchedAt > authSessionCacheTtlMs || !Number.isFinite(expiresAt) || expiresAt <= Date.now() ||
      !parsed.value?.user?.id || parsed.value.user.role !== "consumer" ||
      parsed.value.session.userId !== parsed.value.user.id) {
      return null;
    }

    return parsed.value;
  } catch {
    return null;
  }
}

function toCachedSession(value: AuthSession): AuthSession {
  // Never persist bearer session tokens or extra Better Auth fields (e.g., push tokens)
  // in plaintext AsyncStorage; the bearer token lives exclusively in SecureStore on native.
  const user = value.user;
  return {
    session: {
      id: value.session.id,
      token: "",
      userId: value.session.userId,
      expiresAt: value.session.expiresAt,
    },
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      username: user.username,
      role: user.role,
      ...(user.mustChangePassword !== undefined ? { mustChangePassword: user.mustChangePassword } : {}),
      ...(user.identityUserId !== undefined ? { identityUserId: user.identityUserId } : {}),
      ...(user.sessionMode !== undefined ? { sessionMode: user.sessionMode } : {}),
      ...(user.authorizedServiceAccountIds !== undefined ? { authorizedServiceAccountIds: [...user.authorizedServiceAccountIds] } : {}),
      ...(user.defaultServiceAccountId !== undefined ? { defaultServiceAccountId: user.defaultServiceAccountId } : {}),
      ...(user.accessRevision !== undefined ? { accessRevision: user.accessRevision } : {}),
      ...(user.capabilities !== undefined ? { capabilities: { ...user.capabilities } } : {}),
    },
  };
}

async function writeCachedSession(value: AuthSession): Promise<void> {
  await AsyncStorage.setItem(
    authSessionCacheKey,
    JSON.stringify({ fetchedAt: Date.now(), value: toCachedSession(value) } satisfies AuthSessionCache),
  );
}

async function clearCachedSession(): Promise<void> {
  const privateReads = Promise.allSettled([clearConsumerAccountCache(), clearConsumerProfileCaches()]);
  await AsyncStorage.removeItem(authSessionCacheKey);
  await privateReads;
}

export function AuthSessionProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const authGeneration = useRef(0);

  const refreshSession = useCallback(
    async (options?: { forceNetwork?: boolean }) => {
      const generation = authGeneration.current;
      const tokenRevision = getAuthTokenRevision();
      const token = await getAuthToken();
      if (
        generation !== authGeneration.current ||
        tokenRevision !== getAuthTokenRevision()
      )
        return null;
      if (!token) {
        await clearCachedSession();
        if (
          generation !== authGeneration.current ||
          tokenRevision !== getAuthTokenRevision()
        )
          return null;
        setSession(null);
        setIsLoading(false);
        return null;
      }

      const cachedSession = await readCachedSession();
      if (
        cachedSession &&
        !options?.forceNetwork &&
        generation === authGeneration.current &&
        tokenRevision === getAuthTokenRevision()
      ) {
        setSession(cachedSession);
        setIsLoading(false);
      }

      try {
        const nextSession = await apiRequest<AuthSession>(
          "/api/auth/get-session",
          {},
          { authToken: token },
        );
        if (
          generation !== authGeneration.current ||
          tokenRevision !== getAuthTokenRevision()
        )
          return null;
        setSession(nextSession);
        setPushNotificationScope(nextSession.user.id);
        await writeCachedSession(nextSession);
        return nextSession;
      } catch (error) {
        if (
          generation !== authGeneration.current ||
          tokenRevision !== getAuthTokenRevision()
        )
          return null;
        if (error instanceof ApiRequestError && error.status === 401) {
          await clearAuthToken();
          await clearCachedSession();
          setSession(null);
          return null;
        }

        return options?.forceNetwork ? null : cachedSession;
      } finally {
        if (
          generation === authGeneration.current &&
          tokenRevision === getAuthTokenRevision()
        )
          setIsLoading(false);
      }
    },
    [],
  );

  const clearConsumerScopedCaches = useCallback(async () => {
    clearAllComplaintMemoryCaches();
    clearConsumerUpdateHeadsMemory();
    clearReportStatusMarkers();
    setPushNotificationScope(null);
    await Promise.allSettled([
      clearPendingNotificationResponse(),
      AsyncStorage.getAllKeys().then((keys) => {
        const scoped = keys.filter(
          (key) =>
            key.startsWith("report_list_cache_v1:") ||
            key.startsWith("report_list_cache_v2:") ||
            key.startsWith("active_advisories_cache_v2:") ||
            key.startsWith("public_updates_cache_v1:") ||
            key.startsWith("notification_list_cache_v3:") ||
            key.startsWith("notification_settings_cache_v1:") ||
            key.startsWith("account_outage_status_v1:") ||
            key.startsWith("report_status_event_markers_v1:") ||
            key.startsWith("consumer_update_heads_v1") ||
            key.startsWith("report_autosave_draft_v1:"),
        );
        if (scoped.length) return AsyncStorage.multiRemove(scoped);
      }),
    ]);
  }, []);

  const signOut = useCallback(async () => {
    authGeneration.current += 1;
    const tokenRevision = getAuthTokenRevision();
    const token = await getAuthToken();
    if (tokenRevision !== getAuthTokenRevision()) return;
    if (token) {
      await apiRequest<{ success: boolean }>(
        "/api/auth/sign-out",
        { method: "POST" },
        { authToken: token, timeoutMs: 5_000 },
      ).catch(() => null);
    }
    if (tokenRevision !== getAuthTokenRevision()) return;
    await clearAuthToken();
    if (tokenRevision + 1 !== getAuthTokenRevision()) return;
    await clearCachedSession();
    await clearConsumerScopedCaches();
    if (tokenRevision + 1 !== getAuthTokenRevision()) return;
    setSession(null);
  }, [clearConsumerScopedCaches]);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    return subscribeAuthInvalidated(() => {
      // Any authenticated endpoint can discover that this device was replaced.
      // Clear local state immediately so protected screens fall back to sign-in.
      authGeneration.current += 1;
      void Promise.allSettled([clearCachedSession(), clearConsumerScopedCaches()]);
      setSession(null);
      setIsLoading(false);
    });
  }, [clearConsumerScopedCaches]);

  const value = useMemo(
    () => ({ session, isLoading, refreshSession, signOut }),
    [session, isLoading, refreshSession, signOut],
  );

  return createElement(AuthSessionContext.Provider, { value }, children);
}

export function useAuthSessionContext(): AuthSessionContextValue {
  const value = useContext(AuthSessionContext);

  if (!value) {
    throw new Error(
      "useAuthSessionContext must be used within AuthSessionProvider",
    );
  }

  return value;
}
