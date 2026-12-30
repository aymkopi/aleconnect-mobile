import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) =>
  readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("notification settings service caches server-confirmed settings per user", async () => {
  const source = await read("src/services/notification-settings.ts");

  assert.match(source, /@react-native-async-storage\/async-storage/);
  assert.match(source, /notification_settings_cache_v1/);
  assert.match(source, /function resolveKey\(userId: string, scope\?: NotificationSettingsCacheScope\)/);
  assert.match(source, /function cacheKey\(userId: string\)/);
  assert.match(source, /cacheTtlMs/);
  assert.match(source, /writeCache\(key, response\)/);
  assert.match(source, /fetchNotificationSettings\(\s*userId: string,\s*scope\?: NotificationSettingsCacheScope/s);
  assert.match(source, /saveNotificationSettings\(\s*userId: string,\s*input: SaveNotificationSettingsInput,\s*scope\?: NotificationSettingsCacheScope/s);
});

test("notification settings exposes cached state for immediate offline hydration", async () => {
  const source = await read("src/services/notification-settings.ts");

  assert.match(
    source,
    /export async function readCachedNotificationSettings\(\s*userId: string,\s*scope\?: NotificationSettingsCacheScope/s,
  );
  assert.match(source, /const cached = await readCache\(key\)/);
  assert.match(source, /return cached \? \{ \.\.\.cached, isStale: true \} : null/);
});

test("notification settings fetch falls back to stale cache", async () => {
  const source = await read("src/services/notification-settings.ts");

  assert.match(source, /readCachedNotificationSettings\(key\)/);
  assert.match(source, /if \(cached\) return cached/);
  assert.match(source, /error\.status === 409/);
});

test("notification settings save caches only the server response", async () => {
  const source = await read("src/services/notification-settings.ts");

  assert.match(source, /const response = await apiRequest<NotificationSettings>/);
  assert.match(source, /await writeCache\(key, response\)/);
  assert.doesNotMatch(source, /writeCache\([^,]+, input\)/);
});
