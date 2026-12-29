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
const FILES = ${JSON.stringify(files)};
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys()
  .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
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
