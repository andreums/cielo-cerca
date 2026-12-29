import { expect, test, type Page } from "@playwright/test";
import { api, inicio, hero, plane, TRAFFIC, TVF } from "./fixtures";

const SIZES = { movil: { width: 390, height: 664 }, tablet: { width: 1180, height: 820 }, escritorio: { width: 1440, height: 900 } };
const THEMES = ["midnight", "daylight", "green", "amber", "airport"];
const MODES = ["classic", "compact", "gallery"];
const PLANES = [TVF, plane("b2", 6.3, "RYR45AB", { model: "B38M", route: { origin: { code: "FCO", city: "Rome" }, destination: { code: "VLC", city: "Valencia" } } }),
  plane("b3", 9.8, "ANE8601", { model: "AT76" }), plane("b4", 11.2, "VLG6EB"), plane("b5", 14, null, { model: "EC35", registration: "EC-NLK" }),
  plane("b6", 16, "IBE0450", { model: "A21N" }), plane("b7", 17, "UAE145", { model: "B77W" }), plane("b8", 18, "ECABC", { model: "C172" })];

const prefs = (page: Page, value: object) => page.evaluate((v) => localStorage.setItem("cielo:prefs", JSON.stringify(v)), value);
const noSideScroll = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

async function logos(page: Page) {
  // Sin Docker no hay /logos: se dibuja un marcador para ver la composición.
  await page.route("**/logos/**", (route) => route.fulfill({ contentType: "image/svg+xml",
    body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 20"><rect width="80" height="20" rx="4" fill="#888"/></svg>' }));
}

for (const [size, viewport] of Object.entries(SIZES)) {
  test(`capturas ${size}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize(viewport);
    await logos(page);
    const state = await api(page);
    state.aircraft = PLANES;
    await inicio(page);
    for (const theme of THEMES) for (const mode of MODES) {
      await prefs(page, { theme, mode });
      await page.reload();
      await expect(hero(page)).toBeVisible();
      await noSideScroll(page);
      await page.screenshot({ path: `test-results/vistas/${size}-${theme}-${mode}.png` });
    }
    for (const mode of ["classic", "compact"]) {
      await prefs(page, { theme: "midnight", mode, others: false });
      await page.reload();
      await expect(hero(page)).toBeVisible();
      await page.screenshot({ path: `test-results/vistas/${size}-sinlista-${mode}.png` });
    }
    await prefs(page, { theme: "midnight" });
    await page.reload();
    await page.getByRole("button", { name: "Configuración" }).click();
    await page.screenshot({ path: `test-results/vistas/${size}-x-configuracion.png` });
    await page.keyboard.press("Escape");
    await page.locator(".nearby button").first().click();
    const figure = await page.locator("dialog .figure").evaluate((e) => e.clientHeight / parseFloat(getComputedStyle(e).fontSize));
    expect(figure).toBeLessThan(1.5);
    await page.screenshot({ path: `test-results/vistas/${size}-x-detalle.png` });
  });
}

test("móvil: modelo y distancia visibles sin scroll", async ({ page }) => {
  await logos(page);
  const state = await api(page);
  state.aircraft = [TVF, ...TRAFFIC.slice(1)];
  await inicio(page);
  for (const viewport of [{ width: 390, height: 664 }, { width: 360, height: 640 }, { width: 320, height: 568 }]) {
    await page.setViewportSize(viewport);
    for (const selector of ["h1", ".figure"]) await expect(hero(page).locator(selector)).toBeInViewport({ ratio: 1 });
  }
});

test("320 px con el texto más grande y móvil apaisado, sin scroll horizontal", async ({ page }) => {
  await logos(page);
  const state = await api(page);
  state.aircraft = [plane("z", 37, "EZY98YGAB", { model: "ZZZZ", model_name: "EMBRAER EMB-550 Praetor 600", altitude_ft: 45000, speed_kmh: 1100,
    route: { origin: { code: "SCQ", city: "Santiago de Compostela" }, destination: { code: "FUE", city: "Puerto del Rosario" } } }), ...TRAFFIC.slice(1)];
  await page.setViewportSize({ width: 320, height: 568 });
  await inicio(page);
  for (const mode of MODES) {
    await prefs(page, { theme: "daylight", mode, text: "xlarge" });
    await page.reload();
    await noSideScroll(page);
    await page.screenshot({ path: `test-results/vistas/estrecho-${mode}.png`, fullPage: true });
  }
  await page.setViewportSize({ width: 844, height: 390 });
  for (const mode of MODES) {
    await prefs(page, { theme: "midnight", mode });
    await page.reload();
    await noSideScroll(page);
    for (const selector of ["h1", ".figure"]) await expect(hero(page).locator(selector)).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: `test-results/vistas/apaisado-${mode}.png` });
  }
});

test("estados", async ({ page }) => {
  await page.clock.install();
  await page.setViewportSize(SIZES.movil);
  const state = await api(page);
  const shot = (name: string) => page.screenshot({ path: `test-results/vistas/estado-${name}.png` });
  await page.goto("/");
  await shot("1-lugar");
  await page.getByRole("button", { name: "Introducir coordenadas" }).click();
  await page.getByRole("button", { name: "Guardar ubicación" }).click();
  await shot("2-coordenadas");
  await page.getByRole("button", { name: "Atrás" }).click();
  await page.getByRole("button", { name: "Introducir coordenadas" }).click();
  await page.getByLabel("Latitud").fill("40,42");
  await page.getByLabel("Longitud").fill("-3,70");
  await page.getByRole("button", { name: "Guardar ubicación" }).click();
  await shot("3-radio");
  state.age = 61;
  await page.getByRole("button", { name: "Ver aviones" }).click();
  await shot("4-cargando");
  state.age = 0;
  await page.clock.runFor(16_000);
  await expect(hero(page)).toBeVisible();
  state.fail = true;
  await page.clock.runFor(16_000);
  await shot("5-anteriores");
  await page.clock.runFor(50_000);
  await shot("6-error");
  state.fail = false;
  state.aircraft = [];
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect(page.getByRole("heading", { name: "Sin aviones detectados" })).toBeVisible();
  await shot("7-vacio");
});
