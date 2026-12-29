import { expect, type Page } from "@playwright/test";

export const plane = (icao: string, distance_km: number, callsign: string | null, extra: Record<string, unknown> = {}) => ({
  icao, callsign, lat: 40.45, lon: -3.68, registration: "EC-ABC", model: "A320", model_name: "AIRBUS A-320", distance_km, bearing_deg: 45, track_deg: 270,
  altitude_ft: 12000, speed_kmh: 556, vertical: "descending", vertical_fpm: -900, position_time: new Date().toISOString(), ...extra,
});
export const TVF = plane("39e68a", 4.2, "TVF89AY", {
  registration: "F-HTVQ", model: "B738", model_name: "BOEING 737-800",
  route: { origin: { code: "MRS", city: "Marseille" }, destination: { code: "DSS", city: "Dakar" } },
});
export const TRAFFIC = [plane("a1", 4.2, "IBE123"), plane("a2", 8.1, "RYR45", { model: "B38M" }), plane("a3", 13.7, "VLG9"),
  plane("a4", 17.1, "AEA7", { model: "B789" }), plane("a5", 18, "EZY1")];

/** API simulada: la prueba cambia `aircraft`, `fail` o `age` sobre la marcha. */
export async function api(page: Page) {
  const state = { aircraft: TRAFFIC as unknown[], fail: false, age: 0, calls: [] as string[],
    places: [] as string[], tiles: [] as string[], placeName: null as string | null };
  // Teselas de mentira: ninguna prueba sale a Internet.
  await page.route(/tile\.openstreetmap\.org|www\.ign\.es/, (route) => {
    state.tiles.push(route.request().url());
    return route.fulfill({ contentType: "image/png", body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64") });
  });
  await page.route("**/api/**", (route) => {
    state.calls.push(new URL(route.request().url()).search);
    if (state.fail) return route.fulfill({ status: 502, json: { error: "provider_unavailable" } });
    return route.fulfill({ json: {
      source: { name: "adsb.fi", url: "https://adsb.fi" }, captured_at: new Date().toISOString(),
      age_s: state.age, refresh_s: 15, aircraft: state.aircraft,
    } });
  });
  await page.route(/\/api\/place(\?|\/)/, (route) => {
    const url = new URL(route.request().url());
    state.places.push(url.pathname + url.search);
    if (url.pathname === "/api/place") return route.fulfill({ json: { name: state.placeName } });
    return route.fulfill({ json: { results: [{ name: "Burjassot", detail: "l'Horta Nord, València", lat: 39.51, lon: -0.42 }] } });
  });
  return state;
}

export async function inicio(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Introducir coordenadas" }).click();
  await page.getByLabel("Latitud").fill("40,42");
  await page.getByLabel("Longitud").fill("-3,70");
  await page.getByLabel("Nombre del lugar").fill("Madrid");
  await page.getByRole("button", { name: "Guardar ubicación" }).click();
  await expect(page.getByRole("radio", { name: /10 NM/ })).toBeChecked();
  await page.getByRole("button", { name: "Ver aviones" }).click();
}

export const hero = (page: Page) => page.locator(".traffic > .hero");
export const rows = (page: Page) => page.locator(".nearby li");
export const settings = (page: Page) => page.getByRole("button", { name: "Configuración" }).click();
export const close = (page: Page) => page.getByRole("button", { name: "Cerrar" }).click();
/** Elige una opción de la hoja por su texto. */
export const pick = (page: Page, text: string) => page.locator("dialog[open] label").filter({ hasText: new RegExp(`^(Aa)*${text}$`) }).click();
