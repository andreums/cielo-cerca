import { expect, test } from "@playwright/test";
import { api, close, inicio, hero, pick, plane, rows, settings, TRAFFIC, TVF } from "./fixtures";

test("configuración, panel, cambio de radio y reapertura", async ({ page }) => {
  const state = await api(page);
  await inicio(page);
  await expect(hero(page)).toContainText("IBE123");
  await expect(hero(page)).toContainText("4,2 km");
  await expect(hero(page)).toContainText("3.660 m");
  await expect(hero(page)).toContainText("556 km/h");
  await expect(hero(page)).toContainText("En descenso");
  await expect(hero(page)).toContainText("−4,6 m/s");
  await expect(hero(page).locator(".trend.descending svg")).toBeVisible();
  await expect(hero(page)).toContainText("al noreste");
  await expect(hero(page)).toContainText("Rumbo 270° O");
  await expect(rows(page)).toHaveCount(3);
  await expect(rows(page).first()).toContainText("RYR45");
  await settings(page);
  await pick(page, "20 NM");
  await expect(page.locator("dialog[open]")).toBeVisible();
  await close(page);
  await page.goto("/");
  await expect(page).toHaveURL(/\/panel$/);
  await expect(page.locator(".where")).toContainText("Madrid · 20 NM");
  expect(state.calls.at(-1)).toBe("?lat=40.42&lon=-3.7&radius_nm=20");
});

test("el ejemplo de Transavia: aerolínea, modelo comercial, ruta y unidades", async ({ page }) => {
  const state = await api(page);
  state.aircraft = [TVF];
  await inicio(page);
  await expect(hero(page).getByRole("heading", { level: 1 })).toHaveText("Boeing 737-800");
  await expect(hero(page)).toContainText("Transavia France");
  await expect(hero(page)).toContainText("TVF89AY · F-HTVQ");
  await expect(hero(page)).not.toContainText("B738");
  await expect(hero(page).getByRole("region", { name: "Ruta probable de Marseille a Dakar" })).toContainText("MRS");
  await settings(page);
  await pick(page, "Aeronáuticas");
  await close(page);
  await expect(hero(page)).toContainText("2,3 NM");
  await expect(hero(page)).toContainText("12.000 ft");
  await expect(hero(page)).toContainText("300 kt");
  await expect(hero(page)).toContainText("−900 ft/min");
});

test("sin modelo, sin ruta, sin indicativo y nombre largo", async ({ page }) => {
  const state = await api(page);
  state.aircraft = [plane("34abcd", 2, null, { model: null, model_name: null, registration: null }),
    plane("b2", 6, "XXX1", { model: "E550", model_name: "EMBRAER EMB-550 Praetor 600" })];
  await inicio(page);
  await expect(hero(page).getByRole("heading", { level: 1 })).toHaveText("34ABCD");
  await expect(hero(page).locator(".ids")).toBeEmpty();
  await expect(hero(page).getByText("Ruta probable")).toHaveCount(0);
  await expect(hero(page).locator(".silhouette")).toHaveAttribute("data-shape", "generic-jet");
  await expect(rows(page).first()).toContainText("Embraer EMB-550 Praetor 600");
});

test("la silueta sigue el código, la familia o la categoría", async ({ page }) => {
  const state = await api(page);
  const cases = [["B38M", null, "boeing-737-max-8"], ["A20N", null, "airbus-a320"], ["E190", null, "embraer-ejet"], ["AT72", null, "atr-72"],
    ["EC35", null, "helicopter"], ["C172", null, "light-prop"], ["GLF6", null, "business-jet"], ["ZZZZ", "A7", "helicopter"], ["ZZZZ", "A3", "generic-jet"]];
  for (const [model, category, shape] of cases) {
    state.aircraft = [plane("a1", 4, "IBE1", { model, category })];
    if (page.url() === "about:blank") await inicio(page);
    else await page.reload();
    await expect(hero(page).locator(".silhouette")).toHaveAttribute("data-shape", shape!);
    await expect(hero(page).locator(".silhouette svg")).toBeVisible();
  }
});

test("logotipo oscuro, normal sobre placa o solo el nombre", async ({ page }) => {
  const svg = { contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 1"><rect width="4" height="1"/></svg>' };
  await page.route("**/logos/**", (route) => {
    const file = route.request().url().split("/").pop();
    return file === "IBE-dark.svg" || file === "RYR.svg" || file === "TRA.svg" ? route.fulfill(svg) : route.fulfill({ status: 404 });
  });
  const state = await api(page);
  await page.emulateMedia({ colorScheme: "dark" });
  await inicio(page);
  await expect(hero(page).locator("img.logo")).toHaveAttribute("src", "/logos/IBE-dark.svg");
  state.aircraft = [TRAFFIC[1]];
  await page.reload();
  await expect(hero(page).locator("img.logo.plate")).toHaveAttribute("src", "/logos/RYR.svg");
  state.aircraft = [TVF];
  await page.reload();
  await expect(hero(page).locator("img.logo")).toHaveAttribute("src", "/logos/TRA.svg");
  state.aircraft = [plane("a9", 3, "ANE12")];
  await page.reload();
  await expect(hero(page)).toContainText("Air Nostrum");
  await expect(hero(page).locator("img.logo")).toHaveCount(0);
});

test("detalle de un avión: no cambia el destacado y avisa si sale del radio", async ({ page }) => {
  await page.clock.install();
  const state = await api(page);
  await inicio(page);
  await rows(page).first().getByRole("button").click();
  const detail = page.getByRole("dialog", { name: "Vuelo RYR45" });
  await expect(detail).toContainText("8,1 km");
  state.aircraft = [TRAFFIC[0], plane("a2", 7.5, "RYR45")];
  await page.clock.runFor(16_000);
  await expect(detail).toContainText("7,5 km");
  state.aircraft = [TRAFFIC[0]];
  await page.clock.runFor(16_000);
  await expect(detail).toContainText("Ya no está en el radio");
  await page.keyboard.press("Escape");
  await expect(hero(page)).toContainText("IBE123");
});

for (const [width, height, modes] of [[1180, 820, ["classic", "compact", "gallery"]], [390, 664, ["classic", "compact", "gallery"]]] as const) {
  test(`a ${width} px, ni una ruta nueva ni una lista más corta mueven modelo y distancia`, async ({ page }) => {
    await page.clock.install();
    await page.setViewportSize({ width, height });
    const state = await api(page);
    await inicio(page);
    for (const mode of modes) {
      state.aircraft = TRAFFIC;
      await page.evaluate((m) => localStorage.setItem("cielo:prefs", JSON.stringify({ mode: m })), mode);
      await page.reload();
      await expect(hero(page)).toContainText("IBE123");
      const boxes = async () => [await hero(page).locator("h1").boundingBox(), await hero(page).locator(".figure").boundingBox()].map((b) => [b!.x, b!.y]);
      const before = await boxes();
      state.aircraft = [plane("a1", 4.2, "IBE123", { route: TVF.route })];
      await page.clock.runFor(16_000);
      await expect(hero(page)).toContainText("MRS");
      await expect(rows(page)).toHaveCount(0);
      expect(await boxes(), mode).toEqual(before);
    }
  });
}

test("el detalle distingue un fallo de un avión que se va", async ({ page }) => {
  await page.clock.install();
  const state = await api(page);
  await inicio(page);
  await rows(page).first().getByRole("button").click();
  const detail = page.getByRole("dialog", { name: "Vuelo RYR45" });
  state.fail = true;
  await page.clock.runFor(16_000);
  await expect(detail).toContainText("Datos anteriores");
  await page.clock.runFor(50_000);
  await expect(detail).toContainText("No se han podido actualizar");
  await expect(detail).not.toContainText("Ya no está en el radio");
});

test("al cerrar una hoja el foco vuelve a donde estaba", async ({ page }) => {
  await api(page);
  await inicio(page);
  for (const opener of [page.getByRole("button", { name: "Configuración" }), rows(page).first().getByRole("button")]) {
    await opener.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
    await expect(opener).toBeFocused();
    await page.keyboard.press("Enter");
    await close(page);
    await expect(opener).toBeFocused();
  }
});

test("temas: se guardan, se aplican antes de pintar y el automático sigue al sistema", async ({ page }) => {
  await api(page);
  await page.emulateMedia({ colorScheme: "light" });
  await inicio(page);
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
  expect(await theme()).toBe("daylight");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect.poll(theme).toBe("midnight");
  await settings(page);
  await pick(page, "Amber Night");
  expect(await theme()).toBe("amber");
  await page.route("**/assets/*.js", (route) => route.abort());
  await page.reload();
  expect(await theme()).toBe("amber");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#100D08");
});

test("contraste de los tokens en los cinco temas", async ({ page }) => {
  await api(page);
  await inicio(page);
  const failures = await page.evaluate(() => {
    const light = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
      .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (a: string, b: string) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
    return ["midnight", "daylight", "green", "amber", "airport"].flatMap((theme) => {
      document.documentElement.dataset.theme = theme;
      const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
      const pairs: [string, string, number][] = [["on-accent", "accent", 4.5]];
      for (const back of ["bg", "surface"]) {
        for (const front of ["text", "muted", "accent", "alert"]) pairs.push([front, back, 4.5]);
        pairs.push(["border", back, 3], ["up", back, 3], ["down", back, 3]);
      }
      return pairs.filter(([f, b, min]) => ratio(token(f), token(b)) < min).map(([f, b]) => `${theme}: ${f}/${b} ${ratio(token(f), token(b)).toFixed(2)}`);
    });
  });
  expect(failures).toEqual([]);
});

test("el texto pequeño se guarda y no encoge los botones", async ({ page }) => {
  await api(page);
  await inicio(page);
  const size = () => hero(page).locator("h1").evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  const normal = await size();
  await settings(page);
  await pick(page, "Pequeño");
  await close(page);
  await page.reload();
  expect(await size()).toBeLessThan(normal);
  expect((await page.getByRole("button", { name: "Configuración" }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
});

test("mapa: sitúa los aviones, abre el detalle y recuerda la capa", async ({ page }) => {
  await page.clock.install();
  const state = await api(page);
  state.aircraft = [plane("a1", 4.2, "IBE123", { lat: 40.45, lon: -3.66, track_deg: 90 }), plane("a2", 8, "RYR45", { lat: 40.38, lon: -3.75 })];
  await inicio(page);
  expect(state.tiles).toEqual([]); // sin abrir el mapa no se pide nada fuera
  await page.getByRole("button", { name: "Ver mapa" }).click();
  const markers = page.locator(".plane-marker");
  await expect(markers).toHaveCount(2);
  await expect(page.locator(".plane-marker.featured")).toHaveAttribute("aria-label", /IBE123 · 4,2 km/);
  await expect(page.locator(".plane-marker.featured svg")).toHaveAttribute("style", /rotate\(90deg\)/);
  expect(state.tiles[0]).toContain("tile.openstreetmap.org");
  const before = await markers.first().boundingBox();
  await page.getByRole("button", { name: /RYR45/ }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Vuelo RYR45" })).toBeVisible();
  await close(page);
  await page.locator(".leaflet-control-layers").hover();
  await page.getByText("Ortofoto PNOA").click();
  await expect.poll(() => state.tiles.some((u) => u.includes("pnoa-ma"))).toBe(true);
  state.aircraft = [plane("a1", 3, "IBE123", { lat: 40.44, lon: -3.69 })];
  await page.clock.runFor(16_000);
  await expect(markers).toHaveCount(1);
  expect((await markers.first().boundingBox())!.x).not.toBe(before!.x);
  state.tiles.length = 0;
  await page.reload();
  await expect(markers).toHaveCount(1);
  expect(state.tiles.every((u) => u.includes("pnoa-ma"))).toBe(true);
  await page.getByRole("button", { name: "Ver panel" }).click();
  await expect(hero(page)).toContainText("IBE123");
});

test("radar: sitúa por distancia y dirección, abre el detalle y no sale fuera", async ({ page }) => {
  await page.clock.install();
  const state = await api(page);
  state.aircraft = [plane("a1", 4.63, "IBE123", { bearing_deg: 45 }), plane("a2", 9.26, "RYR45", { bearing_deg: 180 })];
  await inicio(page);
  await page.getByRole("button", { name: "Ver radar" }).click();
  const blips = page.locator(".radar .blip");
  await expect(blips).toHaveCount(2);
  const center = (await page.locator(".radar .me").boundingBox())!, ne = (await blips.nth(0).locator(".hit").boundingBox())!,
    south = (await blips.nth(1).locator(".hit").boundingBox())!;
  const cx = center.x + center.width / 2, cy = center.y + center.height / 2;
  expect(ne.x + ne.width / 2).toBeGreaterThan(cx + 10);
  expect(ne.y + ne.height / 2).toBeLessThan(cy - 10);
  expect(Math.abs(south.x + south.width / 2 - cx)).toBeLessThan(2);
  expect(south.y + south.height / 2 - cy).toBeGreaterThan(40); // 9,26 km de 18,52: a media distancia
  await expect(page.locator(".radar .blip.featured")).toHaveAttribute("aria-label", /IBE123 · 4,6 km · al noreste/);
  await blips.nth(1).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Vuelo RYR45" })).toBeVisible();
  await close(page);
  state.aircraft = [plane("a1", 2, "IBE123", { bearing_deg: 270 })];
  await page.clock.runFor(16_000);
  await expect(blips).toHaveCount(1);
  expect(state.tiles).toEqual([]);
  await page.getByRole("button", { name: "Ver panel" }).click();
  await expect(hero(page)).toContainText("IBE123");
});

test.describe("animaciones", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });
  test("el barrido gira, y se detiene con la reducción de movimiento", async ({ page }) => {
    await api(page);
    await page.addInitScript(() => sessionStorage.setItem("cielo:splash", "1"));
    await inicio(page);
    await page.getByRole("button", { name: "Ver radar" }).click();
    const sweep = page.locator(".radar .sweep");
    await expect(sweep).toHaveCSS("animation-name", "sweep");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(sweep).toHaveCSS("animation-name", "none");
    await expect(page.locator(".radar .blip").first()).toHaveCSS("transition-duration", "0s");
  });

  test("al actualizar no se recrean los aviones y el eco sigue al barrido", async ({ page }) => {
    await page.clock.install();
    const state = await api(page);
    state.aircraft = [plane("a1", 4, "UNO1", { bearing_deg: 10, track_deg: 359 }), plane("a2", 8, "DOS2", { bearing_deg: 200 })];
    await page.addInitScript(() => sessionStorage.setItem("cielo:splash", "1"));
    await inicio(page);
    await page.getByRole("button", { name: "Ver radar" }).click();
    const blips = page.locator(".radar .blip");
    await expect(blips).toHaveCount(2);
    await blips.evaluateAll((nodes) => nodes.forEach((n) => { (n as unknown as { mark: string }).mark = n.getAttribute("aria-label")!.match(/UNO1|DOS2/)![0]; }));
    state.aircraft = [plane("a2", 2, "DOS2", { bearing_deg: 200 }), plane("a1", 6, "UNO1", { bearing_deg: 10, track_deg: 1 }), plane("a3", 9, "TRES", { bearing_deg: 90 })];
    await page.clock.runFor(16_000);
    await expect(blips).toHaveCount(3);
    const marks = await blips.evaluateAll((nodes) => nodes.map((n) => (n as unknown as { mark?: string }).mark ?? "nuevo"));
    expect(marks).toEqual(["UNO1", "DOS2", "nuevo"]);
    const starts = await page.locator(".radar").evaluate((el) => el.getAnimations({ subtree: true })
      .filter((a) => ["sweep", "echo"].includes((a as CSSAnimation).animationName)).map((a) => a.startTime));
    expect(starts).toEqual([0, 0, 0, 0]);
  });
});

test("modos y opciones de lista", async ({ page }) => {
  const state = await api(page);
  state.aircraft = Array.from({ length: 12 }, (_, i) => plane(`a${i}`, i + 1, `VLG${i}`, { route: TVF.route }));
  await inicio(page);
  await settings(page);
  await pick(page, "Compact");
  await close(page);
  await expect(rows(page)).toHaveCount(8);
  await settings(page);
  await page.getByRole("switch", { name: "Mostrar rutas" }).uncheck();
  await page.getByRole("switch", { name: "Mostrar otros aviones" }).uncheck();
  await close(page);
  await expect(rows(page)).toHaveCount(0);
  await expect(hero(page).getByText("Ruta probable")).toHaveCount(0);
});

test("Gallery: oculta los botones, vuelven con una tecla y Esc sale", async ({ page }) => {
  await page.clock.install();
  await api(page);
  await inicio(page);
  await settings(page);
  await pick(page, "Gallery");
  await close(page);
  await expect(rows(page)).toHaveCount(0);
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.clock.runFor(6_000);
  const actions = page.locator(".bar .actions");
  await expect(actions).toHaveCSS("opacity", "0");
  await expect(page.locator(".where")).toContainText("Madrid · 10 NM");
  await page.keyboard.press("Tab");
  await expect(actions).toHaveCSS("opacity", "1");
  await page.getByRole("button", { name: "Configuración" }).focus();
  await page.clock.runFor(20_000);
  await expect(actions).toHaveCSS("opacity", "1"); // con el foco dentro no se esconden
  await page.keyboard.press("Escape");
  await expect(rows(page)).toHaveCount(3);
});

test("permiso denegado, coordenadas incorrectas y nombre del lugar", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_ok, fail) => fail?.({ code: 1 } as GeolocationPositionError);
  });
  await api(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Usar mi ubicación" }).click();
  await expect(page.getByRole("heading", { name: "Ubicación no disponible" })).toBeFocused();
  await page.getByRole("button", { name: "Introducir coordenadas" }).click();
  await page.getByLabel("Latitud").fill("95");
  await page.getByRole("button", { name: "Guardar ubicación" }).click();
  await expect(page.getByLabel("Latitud")).toBeFocused();
  await expect(page.getByLabel("Latitud")).toHaveAttribute("aria-invalid", "true");
  await page.getByLabel("Latitud").fill("39,47");
  await page.getByLabel("Longitud").fill("−0.38");
  await page.getByLabel("Nombre del lugar").fill("Casa");
  await page.getByRole("button", { name: "Guardar ubicación" }).click();
  await page.getByRole("button", { name: "Ver aviones" }).click();
  await expect(page.locator(".where")).toContainText("Casa · 10 NM");
});

test("pide la ubicación al entrar, pone el municipio y admite 50 NM", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 40.4168, longitude: -3.7038 });
  const state = await api(page);
  state.placeName = "Burjassot";
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "¿Hasta qué distancia?" })).toBeVisible();
  await expect(page.locator(".lead")).toHaveText("Burjassot");
  await page.getByText("50 NM").click();
  await expect(page.getByRole("radio", { name: /50 NM/ })).toBeChecked();
  await page.getByRole("button", { name: "Ver aviones" }).click();
  await expect(page.locator(".where")).toContainText("Burjassot · 50 NM");
  expect(state.places[0]).toBe("/api/place?lat=40.42&lon=-3.70");
  expect(state.calls.at(-1)).toContain("radius_nm=50");
});

test("sin permiso se puede buscar un lugar por su nombre", async ({ page }) => {
  const state = await api(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "¿Desde dónde miras?" })).toBeVisible();
  await page.getByRole("button", { name: "Buscar un lugar" }).click();
  await page.getByLabel("Municipio o dirección").fill("burja");
  expect(state.places).toEqual([]); // sin autocompletar
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await page.getByRole("button", { name: /Burjassot/ }).click();
  await page.getByRole("button", { name: "Ver aviones" }).click();
  await expect(page.locator(".where")).toContainText("Burjassot · 10 NM");
});

test("una configuración guardada antes del rediseño sigue valiendo", async ({ page }) => {
  await api(page);
  await page.addInitScript(() => localStorage.setItem("cielo:config", '{"lat":39.47,"lon":-0.38,"radius":5}'));
  await page.goto("/");
  await expect(page.locator(".where")).toContainText("Ubicación elegida · 5 NM");
});

test("el destacado se mantiene salvo que otro esté 1 km más cerca", async ({ page }) => {
  await page.clock.install();
  const state = await api(page);
  await inicio(page);
  await expect(hero(page)).toContainText("IBE123");
  state.aircraft = [plane("a2", 3.5, "RYR45"), plane("a1", 4.2, "IBE123")];
  await page.clock.runFor(16_000);
  await expect(rows(page).first()).toContainText("RYR45");
  await expect(hero(page)).toContainText("IBE123");
  state.aircraft = [plane("a2", 3.1, "RYR45"), plane("a1", 4.2, "IBE123")];
  await page.clock.runFor(16_000);
  await expect(hero(page)).toContainText("RYR45");
});

test("fallo con captura, caducidad a los 60 s y reintento", async ({ page }) => {
  await page.clock.install();
  const state = await api(page);
  await inicio(page);
  await expect(hero(page)).toContainText("IBE123");
  state.fail = true;
  await page.clock.runFor(16_000);
  await expect(page.locator(".status")).toContainText("Datos anteriores ·");
  await expect(hero(page)).toContainText("IBE123");
  await page.clock.runFor(46_000);
  await expect(page.getByRole("heading", { name: "No se pudieron actualizar los aviones" })).toBeVisible();
  await expect(hero(page)).toHaveCount(0);
  state.fail = false;
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect(hero(page)).toContainText("IBE123");
});

test("la antigüedad del servidor cuenta, pero sin fallo no hay «datos anteriores»", async ({ page }) => {
  await page.clock.install();
  const state = await api(page);
  state.age = 61;
  await inicio(page);
  await expect(page.getByRole("heading", { name: "Consultando el cielo" })).toBeVisible();
  state.age = 40;
  await page.clock.runFor(16_000);
  await expect(hero(page)).toContainText("IBE123");
  await expect(page.locator(".status")).not.toContainText("Datos anteriores");
});

test("consulta vacía y error son distintos; vacío invalida la captura", async ({ page }) => {
  await page.clock.install();
  const state = await api(page);
  await inicio(page);
  await expect(hero(page)).toContainText("IBE123");
  state.aircraft = [];
  await page.clock.runFor(16_000);
  await expect(page.getByRole("heading", { name: "Sin aviones detectados" })).toBeVisible();
  state.fail = true;
  await page.clock.runFor(16_000);
  await expect(page.getByRole("heading", { name: "No se pudieron actualizar los aviones" })).toBeVisible();
});

test("cambiar de radio con una petición pendiente descarta la respuesta anterior", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/**", async (route) => {
    const old = route.request().url().includes("radius_nm=10");
    if (old) await held;
    await route.fulfill({ json: {
      source: { name: "adsb.fi", url: "https://adsb.fi" }, captured_at: new Date().toISOString(), age_s: 0, refresh_s: 15,
      aircraft: [old ? plane("old", 1, "VIEJO1") : plane("new", 2, "NUEVO2")],
    } }).catch(() => {});
  });
  await inicio(page);
  await expect(page.getByRole("heading", { name: "Consultando el cielo" })).toBeVisible();
  await settings(page);
  await pick(page, "5 NM");
  await close(page);
  await expect(hero(page)).toContainText("NUEVO2");
  release();
  await page.waitForTimeout(300);
  await expect(hero(page)).toContainText("NUEVO2");
});

test.describe("sin red", () => {
  test.use({ serviceWorkers: "allow" });
  test("abre la interfaz guardada, con sus siluetas, y ofrece reintentar", async ({ page, context }) => {
    await api(page);
    await inicio(page);
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await page.unroute("**/api/**");
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole("button", { name: "Reintentar" })).toBeVisible();
    await expect(page.locator(".where")).toContainText("Madrid · 10 NM");
  });
});

test("instalación: ofrecer desde la configuración y posponer", async ({ page }) => {
  await api(page);
  await inicio(page);
  await page.evaluate(() => dispatchEvent(Object.assign(new Event("beforeinstallprompt"), { prompt: async () => {} })));
  await settings(page);
  await page.getByRole("button", { name: "Instalar la aplicación" }).click();
  await page.getByRole("button", { name: "Ahora no" }).click();
  await expect(hero(page)).toContainText("IBE123");
});

test.describe("pantalla de arranque", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });
  test("sale una vez, se salta tocando y no vuelve en la sesión", async ({ page }) => {
    await api(page);
    await page.goto("/");
    await expect(page.locator("#splash img")).toBeVisible();
    await page.locator("#splash").click();
    await expect(page.locator("#splash")).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("button", { name: "Introducir coordenadas" })).toBeVisible();
    await expect(page.locator("#splash")).toHaveCount(0);
  });
});
