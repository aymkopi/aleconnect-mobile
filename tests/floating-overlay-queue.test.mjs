import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

async function load(path, mocks) {
  const exports = {};
  const source = await readFile(new URL("../" + path, import.meta.url), "utf8");
  new Function(
    "require",
    "exports",
    ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText,
  )((id) => mocks[id] ?? {}, exports);
  return exports;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test("collapsed floating Micro yields to toast and returns after toast exits", async () => {
  const { ToastStore } = await load("src/components/panelui/toast-store.ts", {});
  const store = new ToastStore({ microExitHandoffMs: 20, toastExitHandoffMs: 20 });
  const microEvents = [];
  const unsub = store.subscribeMicro(() => microEvents.push(store.isMicroBlocked()));

  store.setMicroState("micro-1", false);
  assert.equal(store.isMicroBlocked(), false);

  const id = store.show({ label: "Language changed", duration: 0 });
  // Micro is immediately blocked to exit before the toast enters.
  assert.equal(store.isMicroBlocked(), true);
  assert.equal(store.getSnapshot().length, 0);
  assert.equal(store.getQueuedCount(), 1);

  await sleep(45);
  assert.equal(store.getSnapshot().length, 1);
  assert.equal(store.getSnapshot()[0].id, id);
  assert.equal(store.getQueuedCount(), 0);
  assert.equal(store.isMicroBlocked(), true);

  store.hide(id);
  assert.equal(store.getSnapshot().length, 0);
  // Micro stays blocked briefly while toast exit animation completes.
  assert.equal(store.isMicroBlocked(), true);

  await sleep(45);
  assert.equal(store.isMicroBlocked(), false);
  assert.deepEqual(microEvents, [true, false]);

  unsub();
  store.unregisterMicro("micro-1");
});

test("expanded floating Micro queues incoming toasts until collapsed", async () => {
  const { ToastStore } = await load("src/components/panelui/toast-store.ts", {});
  const store = new ToastStore({ microExitHandoffMs: 20, toastExitHandoffMs: 20 });

  store.setMicroState("micro-1", true);
  const id = store.show({ label: "Saved — sending soon", duration: 500 });

  await sleep(45);
  assert.equal(store.isMicroBlocked(), false);
  assert.equal(store.getSnapshot().length, 0);
  assert.equal(store.getQueuedCount(), 1);

  // Collapsing Micro promotes the queued toast after exit handoff.
  store.setMicroState("micro-1", false);
  assert.equal(store.isMicroBlocked(), true);
  assert.equal(store.getSnapshot().length, 0);

  await sleep(45);
  assert.equal(store.getSnapshot().length, 1);
  assert.equal(store.getSnapshot()[0].id, id);
  assert.equal(store.getQueuedCount(), 0);

  store.hideAll();
  assert.equal(store.isMicroBlocked(), false);
  store.unregisterMicro("micro-1");
});

test("active toast blocks newly mounted Micro until toast finishes", async () => {
  const { ToastStore } = await load("src/components/panelui/toast-store.ts", {});
  const store = new ToastStore({ microExitHandoffMs: 20, toastExitHandoffMs: 20 });

  const id = store.show({ label: "Session ended", duration: 0 });
  assert.equal(store.isMicroBlocked(), true);
  assert.equal(store.getSnapshot().length, 1);

  store.setMicroState("micro-1", false);
  assert.equal(store.isMicroBlocked(), true);

  store.hide(id);
  await sleep(45);
  assert.equal(store.isMicroBlocked(), false);
  store.unregisterMicro("micro-1");
});

test("unmounting expanded Micro immediately promotes queued toasts", async () => {
  const { ToastStore } = await load("src/components/panelui/toast-store.ts", {});
  const store = new ToastStore({ microExitHandoffMs: 20, toastExitHandoffMs: 20 });

  store.setMicroState("micro-1", true);
  const id = store.show({ label: "Copied ticket number", duration: 0 });
  assert.equal(store.getQueuedCount(), 1);

  store.unregisterMicro("micro-1");
  assert.equal(store.getSnapshot().length, 1);
  assert.equal(store.getSnapshot()[0].id, id);
  assert.equal(store.getQueuedCount(), 0);

  store.hideAll();
});

test("hiding a queued toast clears queue and unblocks Micro cleanly", async () => {
  const { ToastStore } = await load("src/components/panelui/toast-store.ts", {});
  const store = new ToastStore({ microExitHandoffMs: 200, toastExitHandoffMs: 200 });

  store.setMicroState("micro-1", false);
  const id = store.show({ label: "Transient", duration: 0 });
  assert.equal(store.isMicroBlocked(), true);
  assert.equal(store.getQueuedCount(), 1);

  store.hide(id);
  assert.equal(store.getQueuedCount(), 0);
  assert.equal(store.getSnapshot().length, 0);
  assert.equal(store.isMicroBlocked(), false);
  store.unregisterMicro("micro-1");
});

test("only floating Micro registers with toastStore", async () => {
  const microSource = await readFile(
    new URL("../src/components/panelui/micro.tsx", import.meta.url),
    "utf8",
  );
  assert.match(microSource, /useSyncExternalStore/);
  assert.match(microSource, /toastStore\.subscribeMicro/);
  assert.match(microSource, /if \(!floating \|\| !visible\) return undefined/);
  assert.match(microSource, /toastStore\.unregisterMicro\(microId\)/);
  assert.match(microSource, /const effectiveVisible = visible && \(!floating \|\| !microBlocked\)/);
});
