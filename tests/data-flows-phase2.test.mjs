import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import * as core from '../src/services/consumer-update-queue-core.ts';
import * as nav from '../src/services/notification-navigation.ts';
import * as access from '../src/services/report-queue-access.ts';
import * as coordination from '../src/utils/async-coordination.ts';
import * as transport from '../src/utils/report-transport.ts';
import * as retry from '../src/utils/http-retry.ts';
import * as rateLimit from '../src/utils/rate-limit.ts';
import { fixtureSavedReport } from '../src/features/reports/queue-presentation.ts';

const uuid = '11111111-1111-4111-8111-111111111111';
const scope = {
  principalId: 'principal-1',
  identityUserId: 'identity-1',
  serviceAccountId: 'account-a',
  accessRevision: 2,
  authorizedServiceAccountIds: ['account-a'],
};
const validItem = {
  id: uuid,
  principalId: 'principal-1',
  identityUserId: 'identity-1',
  serviceAccountId: 'account-a',
  accessRevision: 2,
  ticketId: uuid,
  createdAt: '2026-10-23T00:00:00Z',
  status: 'queued',
  attempts: 0,
  error: null,
  nextAttemptAt: 0,
  payload: { kind: 'consumer_update', text: 'Update text', cycleId: null, responseVersion: 0 },
  evidence: [],
  imageKeys: [],
  draftIds: [],
  receipt: null,
};

async function load(path, mocks) {
  const source = await readFile(new URL('../' + path, import.meta.url), 'utf8');
  const exports = {};
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function('require', 'exports', code)((id) => {
    assert.ok(id in mocks, 'Missing mock ' + id);
    return mocks[id];
  }, exports);
  return exports;
}

test('parseConsumerWorkQueueWithQuarantine salvages valid rows and isolates corrupt ones', () => {
  const { items, quarantined } = core.parseConsumerWorkQueueWithQuarantine(
    JSON.stringify([validItem, { id: 'bad' }, null]),
  );
  assert.equal(items.length, 1);
  assert.equal(items[0].id, uuid);
  assert.equal(quarantined.length, 2);

  const broken = core.parseConsumerWorkQueueWithQuarantine('{not-json');
  assert.deepEqual(broken.items, []);
  assert.equal(broken.quarantined.length, 1);
});

test('runQueuedConsumerUpdate marks uncertain outcome on ambiguous error and clears on definite 400', async () => {
  const ambiguous = await core.runQueuedConsumerUpdate(validItem, scope, {
    persist: async () => {},
    send: async () => { throw new Error('Network dropped'); },
    cleanup: async () => {},
  });
  assert.equal(ambiguous.receiptUncertain, true);
  assert.equal(core.consumerUpdateReceiptIsUncertain(ambiguous), true);

  const rejected = await core.runQueuedConsumerUpdate(validItem, scope, {
    persist: async () => {},
    send: async () => { throw Object.assign(new Error('Invalid'), { status: 400 }); },
    cleanup: async () => {},
  });
  assert.equal(rejected.receiptUncertain, false);
  assert.equal(core.consumerUpdateReceiptIsUncertain(rejected), false);
});

test('advisoryReminderPushFromData parses v1 reminder pushes and rejects bad versions', () => {
  assert.deepEqual(
    nav.advisoryReminderPushFromData({
      event: 'advisory.reminder',
      version: 1,
      advisoryId: uuid,
      occurrenceId: 'occ-1',
    }),
    { context: 'advisory', event: 'advisory.reminder', version: 1, advisoryId: uuid, occurrenceId: 'occ-1' },
  );
  assert.equal(nav.advisoryIdFromPushData({ event: 'advisory.reminder', version: 1, advisoryId: uuid }), uuid);
  assert.equal(nav.advisoryReminderPushFromData({ event: 'advisory.reminder', version: 2, advisoryId: uuid }), null);
  assert.equal(nav.advisoryReminderPushFromData({ event: 'advisory.reminder', version: 1, advisoryId: '  ' }), null);
});

test('report-queue resumes remaining photos, stops on 401, and enforces caller scope', async () => {
  const data = new Map();
  let createCalls = 0;
  const uploadedUrls = [];
  let failSecondPhoto = true;
  class Failure extends Error {
    constructor(status, retryable = false, phase = 'evidence upload') {
      super('Failure');
      Object.assign(this, { status, retryable, phase });
    }
  }
  const queue = await load('src/services/report-queue.ts', {
    '@react-native-async-storage/async-storage': {
      getItem: async (k) => data.get(k) ?? null,
      setItem: async (k, v) => data.set(k, v),
    },
    '@react-native-community/netinfo': { fetch: async () => ({ isConnected: true, isInternetReachable: true }) },
    '@/services/api': {
      ApiRequestError: Failure,
      getAuthToken: async () => 'tok',
      apiRequest: async () => ({}),
    },
    '@/features/accounts/contract': {
      normalizeConsumerIdentity: (v) => v,
      normalizeLinkedAccounts: (v) => v,
      readConsistentConsumerAccountSnapshot: async () => ({
        identityUserId: 'identity',
        authorizedServiceAccountIds: ['account'],
        accessRevision: 1,
      }),
    },
    '@/services/report-sync-events': { requestReportRevalidation: () => {} },
    '@/services/report-queue-access': access,
    '@/services/reports': {
      clearReportListCache: async () => {},
      createEvidenceUploads: async () => {
        createCalls += 1;
        return {
          draftId: 'draft-1',
          uploads: [
            { key: 'k1', uploadUrl: 'https://fixture.invalid/1' },
            { key: 'k2', uploadUrl: 'https://fixture.invalid/2' },
          ],
        };
      },
      uploadEvidenceToR2: async (url) => {
        uploadedUrls.push(url);
        if (url.endsWith('/2') && failSecondPhoto) throw new Failure(503, true, 'evidence upload');
      },
      submitComplaint: async (input) => {
        assert.deepEqual(input.draftIds, ['draft-1']);
        assert.deepEqual(input.imageKeys, ['k1', 'k2']);
        return { ticketId: 't-1', ticketNumber: 'TK-1' };
      },
    },
    '@/utils/async-coordination': coordination,
    '@/utils/evidence-image-processing': { readEvidencePhoto: async () => new ArrayBuffer(1), deleteReportEvidence: () => {} },
    '@/utils/report-transport': transport,
    '@/utils/uuid': { createUuidV4: () => '00000000-0000-4000-8000-000000000001' },
  });

  await queue.enqueueReport({
    ...fixtureSavedReport,
    id: 'saved-1',
    idempotencyKey: 'idem-1',
    userId: 'identity',
    identityUserId: 'identity',
    serviceAccountId: 'account',
    accessRevision: 1,
    evidence: [
      { id: 'p1', uri: 'file:///1.webp', size: 10 },
      { id: 'p2', uri: 'file:///2.webp', size: 10 },
    ],
  });

  // First sync: photo 1 succeeds, photo 2 fails transiently.
  await queue.syncReportQueue('identity');
  assert.equal(createCalls, 1);

  // Foreign scope cannot remove or retry.
  await queue.removeQueuedReport('saved-1', 'foreign-identity');
  assert.equal((await queue.listReportQueue('identity')).length, 1);

  // Second sync: reuses draft-1 and only uploads photo 2.
  failSecondPhoto = false;
  uploadedUrls.length = 0;
  await queue.syncReportQueue('identity');
  assert.equal(createCalls, 1);
  assert.deepEqual(uploadedUrls, ['https://fixture.invalid/2']);
  assert.equal((await queue.listReportQueue('identity')).length, 0);
});

test('apiRequest marks non-idempotent POST 500 as not retryable while GET 500 stays retryable', async (t) => {
  const api = await load('src/services/api.ts', {
    '@react-native-async-storage/async-storage': { getItem: async () => null },
    'expo-secure-store': {},
    'react-native': { Platform: { OS: 'web' } },
    '@/constants': { aleconnectApiBaseUrl: 'https://fixture.invalid' },
    '@/utils/rate-limit': rateLimit,
    '@/utils/http-retry': retry,
    '@/utils/report-transport': transport,
    '@/utils/uuid': { createUuidV4: () => '00000000-0000-4000-8000-000000000001' },
  });
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  globalThis.fetch = async () => new Response(JSON.stringify({ error: 'Boom' }), { status: 500 });

  await assert.rejects(
    api.apiRequest('/non-idempotent', { method: 'POST', body: '{}' }),
    (err) => err.status === 500 && err.retryable === false && err.outcomeUnknown === true,
  );
  await assert.rejects(
    api.apiRequest('/read', { method: 'GET' }),
    (err) => err.status === 500 && err.retryable === true,
  );
});

test('signInWithEmail hashes rate-limit keys and normalizes 401 messages', async () => {
  const storageData = new Map();
  const storage = {
    getItem: async (k) => storageData.get(k) ?? null,
    setItem: async (k, v) => storageData.set(k, v),
    removeItem: async (k) => storageData.delete(k),
  };
  class ApiError extends Error {
    constructor(message, status, requestId, phase, retryable, code, retryAfterSeconds) {
      super(message);
      Object.assign(this, { status, requestId, phase, retryable, code, retryAfterSeconds });
    }
  }
  const auth = await load('src/services/auth.ts', {
    '@react-native-async-storage/async-storage': storage,
    '@/services/api': {
      ApiRequestError: ApiError,
      getAuthTokenRevision: () => 0,
      setAuthToken: async () => {},
      apiRequest: async () => { throw new ApiError('Internal SQL user missing', 401); },
    },
  });
  await assert.rejects(
    auth.signInWithEmail({ email: 'consumer@example.com', password: 'wrong' }),
    /^Error: Invalid email or password\.$/,
  );
  const keys = [...storageData.keys()];
  assert.equal(keys.length, 1);
  assert.ok(!keys[0].includes('consumer@example.com'));
  assert.match(keys[0], /^login_attempts_v1:[0-9a-f]{16}$/);
});
