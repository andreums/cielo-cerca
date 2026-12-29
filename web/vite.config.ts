import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/** Service worker con los ficheros de esta compilación. La API queda fuera a propósito. */
function serviceWorker(): Plugin {
  return {
    name: "cielo-sw",
    generateBundle(_, bundle) {
      const files = ["/", "/manifest.webmanifest", "/icon.svg", "/icon-192.png", "/icon-512.png", "/splash.js", "/splash.webp", "/theme.js",
        ...Object.keys(bundle).filter((f) => f !== "index.html").map((f) => `/${f}`)];
      const html = bundle["index.html"];
      const version = createHash("sha256")
        .update(files.join() + (html && "source" in html ? String(html.source) : ""));
      // Los de public/ no llevan huella en el nombre: cuenta su contenido.
      for (const file of readdirSync("public")) version.update(readFileSync(`public/${file}`));
      const id = version.digest("hex").slice(0, 10);
      this.emitFile({
        type: "asset",
        fileName: "sw.js",
        source: `const CACHE = "cielo-${id}";
// Teselas ya vistas: sobreviven a las versiones y permiten ver la zona sin red. Nunca se descargan por adelantado.
const TILES = "cielo-teselas", MAX_TILES = 400, TILE_AGE = 7 * 864e5;
const MAPS = ["https://tile.openstreetmap.org", "https://www.ign.es"];
async function tile(request) {
  const cache = await caches.open(TILES);
  const hit = await cache.match(request.url);
  if (hit && Date.now() - Number(hit.headers.get("x-saved")) < TILE_AGE) return hit;
  try {
    const response = await fetch(request);
    if (response.ok) {
      const headers = new Headers(response.headers);
      headers.set("x-saved", String(Date.now()));
      await cache.put(request.url, new Response(await response.clone().blob(), { headers }));
      const keys = await cache.keys();
      await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_TILES)).map((k) => cache.delete(k)));
    }
    return response;
  } catch (error) {
    if (hit) return hit;
    throw error;
  }
}
const FILES = ${JSON.stringify(files)};
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys()
  .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== TILES).map((k) => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method === "GET" && MAPS.includes(url.origin)) return e.respondWith(tile(e.request));
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api")) return;
  if (e.request.mode === "navigate") return e.respondWith(fetch(e.request).catch(() => caches.match("/")));
  e.respondWith(caches.match(url.pathname).then((hit) => hit ?? fetch(e.request)));
});
`,
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), serviceWorker()],
  server: { proxy: { "/api": "http://127.0.0.1:8000" } },
});
