import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import * as TaskManager from "expo-task-manager";
import { Platform } from "react-native";

import { expoPushProjectId } from "@/constants";

const notificationResponseTaskName = "aleconnect-notification-response";
const pendingNotificationResponseKey = "pending_notification_response_v1";
type NotificationResponseListener = (
  response: Notifications.NotificationResponse,
) => void;
type StoredNotificationResponse = {
  principalId: string | null;
  response: Notifications.NotificationResponse;
};

const notificationResponseListeners = new Set<NotificationResponseListener>();
let notificationResponseOperation: Promise<unknown> = Promise.resolve();
let activePushPrincipalId: string | null = null;

function warnDev(message: string, error?: unknown): void {
  if (typeof __DEV__ !== "undefined" && __DEV__) {
    if (error === undefined) console.warn(message);
    else console.warn(message, error);
  }
}

export function setPushNotificationScope(principalId: string | null): void {
  activePushPrincipalId = principalId;
}

export async function clearPendingNotificationResponse(): Promise<void> {
  activePushPrincipalId = null;
  await serializeNotificationResponseOperation(async () => {
    await AsyncStorage.removeItem(pendingNotificationResponseKey);
  });
}

function isNotificationResponse(
  value: unknown,
): value is Notifications.NotificationResponse {
  if (!value || typeof value !== "object") return false;
  const response = value as Partial<Notifications.NotificationResponse>;
  return (
    typeof response.actionIdentifier === "string" &&
    Boolean(response.notification?.request)
  );
}

function serializeNotificationResponseOperation<T>(operation: () => Promise<T>) {
  const result = notificationResponseOperation.then(operation, operation);
  notificationResponseOperation = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

function storeNotificationResponseAsync(
  response: Notifications.NotificationResponse,
) {
  return serializeNotificationResponseOperation(async () => {
    const payload: StoredNotificationResponse = {
      principalId: activePushPrincipalId,
      response,
    };
    await AsyncStorage.setItem(
      pendingNotificationResponseKey,
      JSON.stringify(payload),
    );

    if (notificationResponseListeners.size === 0) return;

    await AsyncStorage.removeItem(pendingNotificationResponseKey);
    for (const listener of notificationResponseListeners) listener(response);
  });
}

export function subscribeToNotificationResponses(
  listener: NotificationResponseListener,
) {
  notificationResponseListeners.add(listener);
  return () => notificationResponseListeners.delete(listener);
}

if (Platform.OS !== "web") {
  Notifications.addNotificationResponseReceivedListener((response) => {
    void storeNotificationResponseAsync(response).catch((error) => {
      warnDev("Failed to persist notification response", error);
    });
  });
}

if (Platform.OS === "android") {
  if (!TaskManager.isTaskDefined(notificationResponseTaskName)) {
    TaskManager.defineTask<Notifications.NotificationTaskPayload>(
      notificationResponseTaskName,
      async ({ data, error }) => {
        if (!error && isNotificationResponse(data)) {
          await storeNotificationResponseAsync(data);
        }
      },
    );
  }

  void TaskManager.isTaskRegisteredAsync(notificationResponseTaskName)
    .then((isRegistered) =>
      isRegistered
        ? null
        : Notifications.registerTaskAsync(notificationResponseTaskName),
    )
    .catch((error) => {
      warnDev("Failed to register notification response task", error);
    });
}

export const notificationSoundChannels = {
  highCritical: {
    id: "alerts-high-critical",
    name: "High and critical alerts",
    sound: "high_critical_alert.wav",
  },
  info: {
    id: "alerts-info",
    name: "Information alerts",
    sound: "info_alert.wav",
  },
  lowMedium: {
    id: "alerts-low-medium",
    name: "Low and medium alerts",
    sound: "low_medium_alert.wav",
  },
} as const;

type PermissionLike = {
  readonly granted?: boolean;
  readonly status?: "granted" | "denied" | "undetermined";
};

function isPermissionGranted(permission: PermissionLike): boolean {
  return permission.granted === true || permission.status === "granted";
}

async function configureAndroidNotificationChannels(): Promise<void> {
  await Promise.all([
    Notifications.setNotificationChannelAsync(
      notificationSoundChannels.highCritical.id,
      {
        importance: AndroidImportance.MAX,
        lightColor: "#DC2626",
        name: notificationSoundChannels.highCritical.name,
        sound: notificationSoundChannels.highCritical.sound,
        vibrationPattern: [0, 250, 150, 250],
      },
    ),
    Notifications.setNotificationChannelAsync(
      notificationSoundChannels.info.id,
      {
        importance: AndroidImportance.DEFAULT,
        lightColor: "#208AEF",
        name: notificationSoundChannels.info.name,
        sound: notificationSoundChannels.info.sound,
      },
    ),
    Notifications.setNotificationChannelAsync(
      notificationSoundChannels.lowMedium.id,
      {
        importance: AndroidImportance.HIGH,
        lightColor: "#F59E0B",
        name: notificationSoundChannels.lowMedium.name,
        sound: notificationSoundChannels.lowMedium.sound,
      },
    ),
  ]);
}

export function configurePushNotificationHandler(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export function clearLastNotificationResponse(): void {
  if (Platform.OS === "web") return;

  try {
    Notifications.clearLastNotificationResponse();
  } catch (error) {
    warnDev("Failed to clear last notification response", error);
  }
}

async function consumePersistedNotificationResponseAsync(): Promise<Notifications.NotificationResponse | null> {
  return serializeNotificationResponseOperation(async () => {
    const raw = await AsyncStorage.getItem(pendingNotificationResponseKey);
    if (!raw) return null;

    await AsyncStorage.removeItem(pendingNotificationResponseKey);
    try {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && "response" in parsed && "principalId" in parsed) {
        const stored = parsed as StoredNotificationResponse;
        if (stored.principalId && activePushPrincipalId && stored.principalId !== activePushPrincipalId) {
          return null;
        }
        return isNotificationResponse(stored.response) ? stored.response : null;
      }
      return isNotificationResponse(parsed) ? parsed : null;
    } catch {
      return null;
    }
  });
}

export async function consumeLastNotificationResponseAsync(): Promise<Notifications.NotificationResponse | null> {
  if (Platform.OS === "web") {
    return null;
  }

  try {
    const persistedResponse = await consumePersistedNotificationResponseAsync();
    if (persistedResponse) {
      clearLastNotificationResponse();
      return persistedResponse;
    }

    const response = Notifications.getLastNotificationResponse();
    if (response) clearLastNotificationResponse();
    return response;
  } catch (error) {
    warnDev("Failed to get last notification response", error);
    return null;
  }
}

export async function registerForPushNotificationsAsync(): Promise<
  string | null
> {
  if (!Device.isDevice) {
    warnDev("Expo push token unavailable: use a physical device or dev build.");
    return null;
  }

  try {
    const permission = await requestPushNotificationPermissionAsync();
    if (!isPermissionGranted(permission)) {
      warnDev("Expo push token unavailable: notification permission denied.");
      return null;
    }

    if (!expoPushProjectId) {
      warnDev("Expo push token unavailable: missing EAS project id.");
      return null;
    }

    const token = await Notifications.getExpoPushTokenAsync({
      projectId: expoPushProjectId,
    });

    return token.data;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    if (
      Platform.OS === "android" &&
      message.includes("Default FirebaseApp is not initialized")
    ) {
      warnDev(
        "Push registration requires Android FCM setup (google-services.json and a rebuilt app).",
      );
      return null;
    }

    warnDev("Failed to register for push notifications", error);
    return null;
  }
}

export async function requestPushNotificationPermissionAsync() {
  if (Platform.OS === "android") await configureAndroidNotificationChannels();
  const permission = await Notifications.getPermissionsAsync();
  return isPermissionGranted(permission) ? permission : Notifications.requestPermissionsAsync();
}
