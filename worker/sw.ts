// the service worker: keeps a copy of the shop on the device, so it opens without a connection.
// the build fills in the lists below (serviceWorker in vite.config.ts) and writes it to /sw.js
declare const __BASE__: string;
declare const __SHELL__: { version: string; files: string[]; entry: string };
declare const __PHOTOS__: { version: string; files: string[] };

// typescript only knows that this is some kind of worker
const sw = self as unknown as ServiceWorkerGlobalScope;

// github pages shares one origin between projects, so only caches with this name are ours
const PREFIX = "hazstore-";
const SHELL_CACHE = PREFIX + "shell-" + __SHELL__.version;
const PHOTO_CACHE = PREFIX + "photos-" + __PHOTOS__.version;
const CATALOG = __BASE__ + "data/products.json";
// how long to wait for a slow connection before showing the saved copy
const PATIENCE = 3000;

sw.addEventListener("install", (event) => {
  event.waitUntil(saveShell().then(savePhotos));
});

// a new version takes over once every tab of the old one is closed,
// so an open page never loses the files it still needs
sw.addEventListener("activate", (event) => {
  event.waitUntil(removeOldCaches().then(() => sw.clients.claim()));
});

sw.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== sw.location.origin || !url.pathname.startsWith(__BASE__)) {
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(freshFirst(event, __BASE__, false));
  } else if (url.pathname === CATALOG) {
    // prices and stock come from the network whenever there is one
    event.respondWith(freshFirst(event, CATALOG, true));
  } else if (url.pathname.startsWith(__BASE__ + "assets/products/")) {
    event.respondWith(photo(event, url.pathname));
  } else {
    event.respondWith(savedFirst(request, url.pathname));
  }
});

async function saveShell() {
  const cache = await caches.open(SHELL_CACHE);
  // past the browser's own cache, which can still hold files from before a deploy
  await cache.addAll(__SHELL__.files.map((file) => new Request(file, { cache: "reload" })));
  const page = await cache.match(__BASE__);
  if (!(await page?.text())?.includes(__SHELL__.entry)) {
    await caches.delete(SHELL_CACHE);
    throw new Error("The saved page belongs to another version, trying again on the next visit.");
  }
}

// one small copy of every photo. a photo that fails is not worth losing the offline shop for
async function savePhotos() {
  const { connection } = navigator as WorkerNavigator & { connection?: { saveData?: boolean } };
  if (connection?.saveData) {
    return;
  }
  const cache = await caches.open(PHOTO_CACHE);
  await Promise.allSettled(__PHOTOS__.files.map(async (file) => (await cache.match(file)) ?? cache.add(file)));
}

async function removeOldCaches() {
  const names = await caches.keys();
  const old = names.filter((name) => name.startsWith(PREFIX) && name !== SHELL_CACHE && name !== PHOTO_CACHE);
  await Promise.all(old.map((name) => caches.delete(name)));
}

async function freshFirst(event: FetchEvent, savedAs: string, keep: boolean): Promise<Response> {
  const cache = await caches.open(SHELL_CACHE);
  const saved = await cache.match(savedAs);
  const network = fetch(event.request).then(async (response) => {
    if (keep && response.ok) {
      await cache.put(savedAs, response.clone());
    }
    return saved && response.status >= 500 ? saved : response;
  });
  if (!saved) {
    return network;
  }
  // a late answer is still saved for the next visit
  event.waitUntil(network.catch(() => undefined));
  const waited = new Promise<Response>((resolve) => setTimeout(() => resolve(saved), PATIENCE));
  return Promise.race([network.catch(() => saved), waited]);
}

async function savedFirst(request: Request, path: string) {
  const cache = await caches.open(SHELL_CACHE);
  return (await cache.match(path)) ?? fetch(request);
}

// the size that was asked for, or without a connection the largest copy there is
async function photo(event: FetchEvent, path: string): Promise<Response> {
  const cache = await caches.open(PHOTO_CACHE);
  const saved = await cache.match(path);
  if (saved) {
    return saved;
  }
  try {
    const response = await fetch(event.request);
    if (response.ok) {
      event.waitUntil(cache.put(path, response.clone()));
    }
    return response;
  } catch (error) {
    const name = path.replace(/(-320|-640)?\.webp$/, "");
    for (const size of ["", "-640", "-320"]) {
      const other = await cache.match(name + size + ".webp");
      if (other) {
        return other;
      }
    }
    throw error;
  }
}
