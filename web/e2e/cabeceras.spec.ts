import { expect, test } from "@playwright/test";
import { api, close, hero, inicio, pick, settings } from "./fixtures";

test.skip(!process.env.BASE_URL, "Solo contra el contenedor: vite preview no pone las cabeceras.");
test.use({ serviceWorkers: "allow", contextOptions: { reducedMotion: "no-preference" } });

test("la política de contenido no bloquea nada de la aplicación", async ({ page, context }) => {
  const blocked: string[] = [];
  await page.exposeFunction("cspViolation", (text: string) => blocked.push(text));
  await page.addInitScript(() => document.addEventListener("securitypolicyviolation",
    (e) => (window as unknown as { cspViolation: (t: string) => void }).cspViolation(`${e.violatedDirective} ${e.blockedURI}`)));
  page.on("console", (m) => { if (/Content Security Policy|Permissions.Policy/i.test(m.text())) blocked.push(m.text()); });
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 40.4168, longitude: -3.7038 });
  const state = await api(page);

  const response = await page.goto("/");
  expect(response!.headers()["content-security-policy"]).toContain("default-src 'self'");
  await page.locator("#splash").click();
  await page.getByRole("button", { name: "Ver aviones" }).click();
  await expect(hero(page).locator(".silhouette svg")).toBeVisible();
  await expect(hero(page).locator("img.logo")).toBeVisible();
  await settings(page);
  await pick(page, "Gallery");
  await close(page);
  await page.getByRole("button", { name: "Pantalla completa" }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Ver radar" }).click();
  await expect(page.locator(".radar .blip").first()).toBeVisible();
  await page.getByRole("button", { name: "Ver mapa" }).click();
  await expect(page.locator(".plane-marker").first()).toBeVisible();
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  state.aircraft = [];
  await context.setOffline(true);
  await page.unroute("**/api/**");
  await page.reload();
  await expect(page.getByRole("button", { name: "Reintentar" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.fonts.check('16px "Geist"'))).toBe(true);
  expect(blocked).toEqual([]);
});

test("lo que no existe es un 404", async ({ request }) => {
  for (const path of ["/.env", "/.git/config", "/wp-login.php", "/assets/nada.js"]) expect((await request.get(path)).status(), path).toBe(404);
  for (const path of ["/", "/panel", "/configurar"]) expect((await request.get(path)).status(), path).toBe(200);
  expect((await request.post("/")).status()).toBe(405);
});

test("las teselas vistas quedan guardadas en el dispositivo", async ({ page }) => {
  // Contra los servicios reales: el service worker es quien las pide.
  await page.addInitScript(() => localStorage.setItem("cielo:config", '{"lat":40.42,"lon":-3.7,"radius":10,"label":"Madrid"}'));
  await page.goto("/panel");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await page.getByRole("button", { name: "Ver mapa" }).click();
  await expect.poll(() => page.evaluate(async () => (await (await caches.open("cielo-teselas")).keys()).length), { timeout: 20_000 }).toBeGreaterThan(0);
  await expect(page.locator(".leaflet-tile-loaded").first()).toBeVisible();
});
