import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

function makeResponse(body, ok = true) {
  return { ok, body, clone() { return makeResponse(this.body, this.ok); } };
}

function createHarness(network) {
  const stores = new Map();
  const handlers = {};
  const calls = { skipWaiting: 0, claim: 0, fetch: [] };
  const keyOf = (req) => {
    const raw = typeof req === "string" ? req : req.url;
    return raw.startsWith("/") ? harness.origin + raw : raw;
  };
  function makeCache(name) {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name);
    return {
      async add(resource) {
        const url = typeof resource === "string" && resource.startsWith("/") ? harness.origin + resource : resource;
        const response = await harness.fetch(url);
        if (!response.ok) throw new Error("bad precache " + url);
        store.set(url, response.clone());
      },
      async match(req) {
        const url = keyOf(req);
        if (store.has(url)) return store.get(url).clone();
        return undefined;
      },
      async put(req, response) { store.set(keyOf(req), response.clone()); },
    };
  }
  const harness = {
    origin: "https://iron.test",
    stores,
    handlers,
    calls,
    async fetch(input) {
      const url = typeof input === "string" ? input : input.url;
      calls.fetch.push(url);
      const body = network(url);
      if (body === null) throw new Error("network down");
      return makeResponse(body);
    },
  };
  const sandbox = {
    console,
    URL,
    Response: class { constructor(body, init) { this.body = body; this.status = init?.status ?? 200; } },
    Promise,
    Set,
    Map,
    fetch: (input) => harness.fetch(input),
    caches: {
      open: async (name) => makeCache(name),
      keys: async () => [...stores.keys()],
      delete: async (name) => stores.delete(name),
    },
    self: {
      location: { origin: harness.origin },
      addEventListener: (type, fn) => { handlers[type] = fn; },
      skipWaiting: async () => { calls.skipWaiting++; },
      clients: { claim: async () => { calls.claim++; } },
    },
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(readFileSync(new URL("../public/service-worker.js", import.meta.url), "utf8"), sandbox);
  return harness;
}

function event(harness, request) {
  const evt = {
    request,
    response: null,
    done: null,
    respondWith(promise) { this.response = promise; },
    waitUntil(promise) { this.done = promise; return promise; },
  };
  return evt;
}

test("service worker forces fresh entry assets and migrates caches", async () => {
  let version = "v1";
  const harness = createHarness((url) => {
    if (version === null || url.includes("missing-font")) return null;
    return version + ":" + url;
  });
  const { handlers, calls, stores, origin } = harness;

  // install: resilient precache + skipWaiting
  const install = event(harness, {});
  handlers.install(install);
  await install.done;
  assert.ok(stores.size >= 1, "precache created a cache");
  assert.ok(calls.skipWaiting >= 1, "new service worker activates immediately");

  // seed an old-prefix cache and a stale entry bundle
  stores.set("iron-force-public-oldoldold", new Map());
  const cacheName = [...stores.keys()].find((key) => key.startsWith("iron-force-public-") && key !== "iron-force-public-oldoldold");
  const cache = stores.get(cacheName);
  cache.set(origin + "/assets/index-pylL1wjB.js", makeResponse("stale-bundle"));
  cache.set(origin + "/assets/font.woff2", makeResponse("cached-font"));

  // activate: old caches deleted, clients claimed
  const activate = event(harness, {});
  handlers.activate(activate);
  await activate.done;
  assert.equal(stores.has("iron-force-public-oldoldold"), false);
  assert.equal(calls.claim >= 1, true);

  // entry JS is network-first: fresh version wins over stale cache
  version = "v2";
  const jsEvent = event(harness, { url: origin + "/assets/index-pylL1wjB.js", method: "GET", mode: "cors" });
  handlers.fetch(jsEvent);
  const jsResponse = await jsEvent.response;
  assert.match(jsResponse.body, /^v2:/);
  assert.equal(cache.get(origin + "/assets/index-pylL1wjB.js").body.startsWith("v2:"), true);

  // hashed font stays cache-first: no network fetch for it
  const before = calls.fetch.length;
  const fontPath = "/assets/manrope-latin-400-normal-PaqtzbVb.woff2";
  cache.set(origin + fontPath, makeResponse("cached-font"));
  const fontEvent = event(harness, { url: origin + fontPath, method: "GET", mode: "cors" });
  handlers.fetch(fontEvent);
  const fontResponse = await fontEvent.response;
  assert.equal(fontResponse.body, "cached-font");
  assert.equal(calls.fetch.length, before);

  // navigation offline falls back to cached '/'
  cache.set(origin + "/", makeResponse("cached-home"));
  const offline = createHarness(() => null);
  // reuse same handlers by evaluating offline fallback through a fresh fetch event on original harness with network down:
  version = null;
  const navEvent = event(harness, { url: origin + "/ai", method: "GET", mode: "navigate" });
  handlers.fetch(navEvent);
  const navResponse = await navEvent.response;
  assert.equal(navResponse.body, "cached-home");
  void offline;

  // API requests are not intercepted
  version = "v2";
  const apiEvent = event(harness, { url: origin + "/api/v1/ready", method: "GET", mode: "cors" });
  handlers.fetch(apiEvent);
  assert.equal(apiEvent.response, null);
});
