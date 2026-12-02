/* Version must match ABG_VERSION in js/version.js */
const VERSION = "23";
const CACHE = "backrooms-v" + VERSION;
const Q = "?v=" + VERSION;

const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest" + Q,
  "./sw.js" + Q,
  "./css/game.css" + Q,
  "./js/version.js" + Q,
  "./js/pwa.js" + Q,
  "./js/util.js" + Q,
  "./js/hero.js" + Q,
  "./js/audio.js" + Q,
  "./js/stealer-photo.js" + Q,
  "./js/entity-art.js" + Q,
  "./js/sprites.js" + Q,
  "./js/textures.js" + Q,
  "./js/levels.js" + Q,
  "./js/engine.js" + Q,
  "./icons/icon-192.png" + Q,
  "./icons/icon-512.png" + Q,
  "./icons/apple-touch-icon.png" + Q
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key !== CACHE;
      }).map(function (key) {
        return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function isShell(url) {
  return url.pathname.endsWith("/") || url.pathname.endsWith("index.html") || url.pathname.endsWith("manifest.webmanifest");
}

function fromCache(req) {
  return caches.match(req).then(function (hit) {
    if (hit) return hit;
    if (isShell(new URL(req.url))) return caches.match("./index.html");
    return null;
  });
}

function put(req, res) {
  if (!res || !res.ok || res.type === "opaque") return;
  const copy = res.clone();
  caches.open(CACHE).then(function (cache) { cache.put(req, copy); }).catch(function () {});
}

self.addEventListener("fetch", function (event) {
  const req = event.request;
  if (req.method !== "GET") return;
  if (req.cache === "only-if-cached" && req.mode !== "same-origin") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    new Promise(function (resolve) {
      let settled = false;
      function finish(res) {
        if (settled) return;
        settled = true;
        resolve(res || new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } }));
      }
      const timer = setTimeout(function () {
        fromCache(req).then(finish);
      }, isShell(url) ? 2500 : 4000);
      fetch(req).then(function (res) {
        clearTimeout(timer);
        put(req, res);
        finish(res);
      }).catch(function () {
        clearTimeout(timer);
        fromCache(req).then(finish);
      });
    })
  );
});
