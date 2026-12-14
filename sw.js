/* =========================================================
   SERVICE WORKER (sw.js)
   A small helper script that the browser runs in the
   background. It saves a copy of the app's files on your
   phone, so the installed app opens fast and also works
   with no internet.

   How it works ("network first"):
   - When you are online, it always gets the NEWEST files
     from GitHub and saves a copy.
   - When you are offline, it uses the saved copy.
   ========================================================= */

// Change this name when you want to throw away all old saved copies.
const CACHE_NAME = "study-tracker-v11";

// The files the app needs. They are saved when the app is installed.
const APP_FILES = [
  "./",
  "./index.html",
  "./css/style.css",
  "./js/config.js",
  "./js/app.js",
  "./manifest.webmanifest",
  "./images/logo.svg",
  "./images/icon-192.png",
  "./images/icon-512.png"
];

// 1. INSTALL: save the app files
self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      // save each file on its own, so one missing file can't stop the app from installing
      return Promise.all(APP_FILES.map(function (file) {
        return cache.add(file).catch(function () { console.log("Could not save " + file); });
      }));
    })
  );
  self.skipWaiting();   // start using this new version straight away
});

// 2. ACTIVATE: delete saved copies from older versions
self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(names.map(function (name) {
        if (name !== CACHE_NAME) return caches.delete(name);
      }));
    })
  );
  self.clients.claim();
});

// 3. FETCH: every time the app asks for a file
self.addEventListener("fetch", function (event) {
  const request = event.request;

  // The PDF reader (PDF.js from cdnjs) never changes, so: use the saved copy if we have one,
  // otherwise download it once and save it. After that, notes open even with no internet.
  if (request.method === "GET" && new URL(request.url).hostname === "cdnjs.cloudflare.com") {
    event.respondWith(
      caches.match(request).then(function (saved) {
        return saved || fetch(request).then(function (response) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
          return response;
        });
      })
    );
    return;
  }

  // only handle normal "get" requests for OUR files (not eLearning, WhatsApp or Google Fonts)
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  // "no-cache" = always ask GitHub for the newest version (never use an old saved copy while online).
  // Page loads ("navigate") must be fetched as they are, so only the other files get "no-cache".
  const freshRequest = request.mode === "navigate" ? request : new Request(request.url, { cache: "no-cache" });

  event.respondWith(
    fetch(freshRequest)
      .then(function (response) {
        // online: save a fresh copy, then use it
        const copy = response.clone();
        caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
        return response;
      })
      .catch(function () {
        // offline: use the saved copy ("ignoreSearch" makes style.css?v=5 match style.css)
        return caches.match(request, { ignoreSearch: true }).then(function (saved) {
          return saved || caches.match("./index.html");
        });
      })
  );
});

// 4. PUSH: a reminder from the reminder server arrived (this works even when the app is closed)
self.addEventListener("push", function (event) {
  let message = { title: "Study Tracker", body: "You have a reminder 📚" };
  try { if (event.data) message = event.data.json(); } catch (error) {}
  event.waitUntil(
    self.registration.showNotification(message.title, {
      body: message.body,
      icon: "images/icon-192.png",
      badge: "images/icon-192.png",
      tag: message.tag || undefined,        // the same reminder twice replaces itself
      vibrate: [200, 100, 200, 100, 300]
    })
  );
});

// 5. NOTIFICATION CLICK: tapping a reminder opens the app
self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (windows) {
      for (const w of windows) {
        if ("focus" in w) return w.focus();      // the app is already open: bring it to the front
      }
      return self.clients.openWindow("./");       // otherwise open it
    })
  );
});
