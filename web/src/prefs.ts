import { useState } from "react";
import type { Units } from "./units";

export const THEMES = [
  ["auto", "Según el sistema"], ["midnight", "Midnight"], ["daylight", "Daylight"],
  ["green", "Aviation Green"], ["amber", "Amber Night"], ["airport", "Airport"],
] as const;
export const MODES = [["classic", "Classic"], ["compact", "Compact"], ["gallery", "Gallery"], ["map", "Mapa"], ["radar", "Radar"]] as const;
export const TEXT_SIZES = [["small", "Pequeño"], ["normal", "Normal"], ["large", "Grande"], ["xlarge", "Muy grande"]] as const;

export interface Prefs {
  theme: (typeof THEMES)[number][0];
  mode: (typeof MODES)[number][0];
  text: (typeof TEXT_SIZES)[number][0];
  units: Units;
  map: "osm" | "ign" | "pnoa";
  others: boolean;
  routes: boolean;
}
const DEFAULTS: Prefs = { theme: "auto", mode: "classic", text: "normal", units: "metric", map: "osm", others: true, routes: true };
const KEY = "cielo:prefs";

function load(): Prefs {
  try {
    const stored = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
    const known = (list: readonly (readonly [string, string])[], value: string) => list.some(([id]) => id === value);
    return {
      theme: known(THEMES, stored.theme) ? stored.theme : DEFAULTS.theme,
      mode: known(MODES, stored.mode) ? stored.mode : DEFAULTS.mode,
      text: known(TEXT_SIZES, stored.text) ? stored.text : DEFAULTS.text,
      units: stored.units === "aviation" ? "aviation" : "metric",
      map: ["ign", "pnoa"].includes(stored.map) ? stored.map : "osm",
      others: stored.others !== false,
      routes: stored.routes !== false,
    };
  } catch {
    return DEFAULTS;
  }
}

export function usePrefs() {
  const [prefs, setPrefs] = useState(load);
  function change(patch: Partial<Prefs>) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* dura lo que la pestaña */ }
    // theme.js es quien pinta el tema y el tamaño, aquí y antes de cargar.
    dispatchEvent(new Event("cielo:prefs"));
  }
  return [prefs, change] as const;
}
