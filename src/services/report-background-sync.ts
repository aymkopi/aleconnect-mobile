import { PANELUI_PREVIEW } from "@/constants/panelui-preview";
import * as BackgroundTask from "expo-background-task";
import * as TaskManager from "expo-task-manager";
import { Platform } from "react-native";

import {
  apiRequest,
  getAuthToken,
  type AuthSession,
} from "@/services/api";
import { normalizeConsumerIdentity } from "@/features/accounts/contract";
import { syncReportQueue } from "@/services/report-queue";
import { syncConsumerUpdateQueue } from "@/services/consumer-update-queue";
import { recordReportSubmissionCompletions } from "@/services/report-submission-events";

const reportSyncTaskName = "aleconnect-report-queue-sync";

if (Platform.OS !== "web") {
  TaskManager.defineTask(reportSyncTaskName, async () => {
    if (PANELUI_PREVIEW) return BackgroundTask.BackgroundTaskResult.Success;
    try {
      const authToken = await getAuthToken();
      if (!authToken) return BackgroundTask.BackgroundTaskResult.Success;

      const session = await apiRequest<AuthSession>(
        "/api/auth/get-session",
        {},
        { authToken },
      );
      const access = normalizeConsumerIdentity(
        await apiRequest<unknown>("/api/mobile/consumer-identity", {}, { authToken, phase: "metadata" }),
        session.user,
      );
      const results = await syncReportQueue({
        identityUserId: access.identityUserId,
        authorizedServiceAccountIds: access.authorizedServiceAccountIds,
        accessRevision: access.accessRevision,
      });
      await recordReportSubmissionCompletions(results);
      await syncConsumerUpdateQueue();
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch (error) {
      if (typeof __DEV__ !== "undefined" && __DEV__) {
        console.warn("[report-background-sync] failed", {
          status: (error as { status?: number })?.status,
          code: (error as { code?: string })?.code,
        });
      }
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

export async function ensureReportBackgroundSyncRegistered() {
  if (PANELUI_PREVIEW || Platform.OS === "web") return;
  const status = await BackgroundTask.getStatusAsync();
  if (status !== BackgroundTask.BackgroundTaskStatus.Available) return;
  if (await TaskManager.isTaskRegisteredAsync(reportSyncTaskName)) return;

  await BackgroundTask.registerTaskAsync(reportSyncTaskName, {
    minimumInterval: 15,
  });
}
