import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

// Synthetic harness only. The contract under test: an authenticated app
// must never cache pages, API responses or organization data; the public
// offline notice is the single cached asset.
const swSource = await readFile(new URL("../public/sw.js", import.meta.url), "utf8");

function loadWorker({ fetchImpl }) {
  const listeners = {};
  const stores = new Map();
  const cacheFor = (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const entries = stores.get(name);
    return {
      addAll: async (urls) => urls.forEach((u) => entries.set(u, { url: u, offline: true })),
      match: async (u) => entries.get(u),
      put: async (u, r) => entries.set(u, r),
    };
  };
  const self = {
    location: { origin: "https://os.basoul.net" },
    addEventListener: (type, fn) => { listeners[type] = fn; },
    skipWaiting: async () => { self.skipped = true; },
    clients: { claim: async () => { self.claimed = true; } },
  };
  const caches = {
    open: async (name) => cacheFor(name),
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
  };
  vm.runInNewContext(swSource, { self, caches, fetch: fetchImpl, URL, Response, console });
  return { listeners, stores, self };
}

const waitable = () => {
  let promise;
  return { event: { waitUntil: (p) => { promise = p; } }, done: () => promise };
};

test("install caches only the public offline notice and activates at once", async () => {
  const { listeners, stores, self } = loadWorker({ fetchImpl: async () => ({}) });
  const { event, done } = waitable();
  listeners.install(event);
  await done();
  assert.equal(self.skipped, true);
  const cached = [...stores.values()].flatMap((entries) => [...entries.keys()]);
  assert.deepEqual(cached, ["/offline.html"]);
});

test("activate deletes older caches and claims clients", async () => {
  const { listeners, stores, self } = loadWorker({ fetchImpl: async () => ({}) });
  stores.set("basoul-os-public-v0", new Map([["/old", {}]]));
  const install = waitable(); listeners.install(install.event); await install.done();
  const activate = waitable(); listeners.activate(activate.event); await activate.done();
  assert.equal(self.claimed, true);
  assert.deepEqual([...stores.keys()], ["basoul-os-public-v1"]);
});

test("online navigation comes from the network and is never cached", async () => {
  const page = { body: "private dashboard" };
  const { listeners, stores } = loadWorker({ fetchImpl: async () => page });
  const install = waitable(); listeners.install(install.event); await install.done();
  let responded;
  listeners.fetch({
    request: { method: "GET", mode: "navigate", url: "https://os.basoul.net/" },
    respondWith: (p) => { responded = p; },
  });
  assert.equal(await responded, page);
  const cached = [...stores.values()].flatMap((entries) => [...entries.keys()]);
  assert.deepEqual(cached, ["/offline.html"]);
});

test("offline navigation falls back to the public notice only", async () => {
  const { listeners } = loadWorker({
    fetchImpl: async () => { throw new Error("offline"); },
  });
  const install = waitable(); listeners.install(install.event); await install.done();
  let responded;
  listeners.fetch({
    request: { method: "GET", mode: "navigate", url: "https://os.basoul.net/projects" },
    respondWith: (p) => { responded = p; },
  });
  assert.equal((await responded).url, "/offline.html");
});

test("API, auth, cross-origin and non-GET requests are never intercepted", async () => {
  const { listeners } = loadWorker({ fetchImpl: async () => ({}) });
  const cases = [
    { method: "GET", mode: "cors", url: "https://os.basoul.net/api/projects" },
    { method: "GET", mode: "cors", url: "https://os.basoul.net/auth/session" },
    { method: "GET", mode: "navigate", url: "https://example.com/" },
    { method: "POST", mode: "navigate", url: "https://os.basoul.net/login" },
  ];
  for (const request of cases) {
    let intercepted = false;
    listeners.fetch({ request, respondWith: () => { intercepted = true; } });
    assert.equal(intercepted, false, request.url);
  }
});

test("manifest is desktop-ready: any orientation, 512 any and maskable", async () => {
  const manifest = await readFile(new URL("../app/manifest.ts", import.meta.url), "utf8");
  assert.match(manifest, /orientation: "any"/);
  assert.match(manifest, /basoul-512\.png", sizes: "512x512", type: "image\/png", purpose: "any"/);
  assert.match(manifest, /purpose: "maskable"/);
  assert.match(manifest, /اختبار مغلق وبالدعوات/);
});
