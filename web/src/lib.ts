import airlines from "./data/airlines.json";
import models from "./data/models.json";

export type Radius = 5 | 10 | 20 | 50;
export const RADII: Radius[] = [5, 10, 20, 50];
export interface Config { lat: number; lon: number; radius: Radius; label?: string }

export interface Airport { code: string; city: string }

export interface Aircraft {
  icao: string;
  callsign: string | null;
  registration: string | null;
  model: string | null;
  model_name?: string | null;
  category?: string | null;
  airline?: string | null;
  lat: number;
  lon: number;
  distance_km: number;
  bearing_deg?: number | null;
  track_deg?: number | null;
  altitude_ft: number | null;
  speed_kmh: number | null;
  vertical: "climbing" | "descending" | "level" | null;
  vertical_fpm?: number | null;
  position_time: string;
  route?: { origin: Airport; destination: Airport } | null;
}
export interface Nearby { source: { name: string; url: string }; captured_at: string; age_s: number; refresh_s: number; aircraft: Aircraft[] }

export const STALE_LIMIT_S = 60;
export const MY_PLACE = "Mi ubicación";
const KEY = "cielo:config";

export const inRange = (value: number, limit: number) => Number.isFinite(value) && Math.abs(value) <= limit;

/** Admite coma o punto decimal y el signo menos tipográfico. Devuelve NaN si no es un número. */
export function parseCoordinate(text: string): number {
  const clean = text.trim().replace("−", "-").replace(",", ".");
  return /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(clean) ? Number(clean) : NaN;
}

export function loadConfig(): Config | null {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return value && inRange(value.lat, 90) && inRange(value.lon, 180) && RADII.includes(value.radius) ? value : null;
  } catch {
    return null;
  }
}

export function saveConfig(config: Config) {
  try {
    localStorage.setItem(KEY, JSON.stringify(config));
  } catch {
    // Sin almacenamiento (modo privado) la elección dura lo que la pestaña.
  }
}

export const coordinate = (value: number) => value.toFixed(2).replace(".", ",").replace("-", "−");

export const placeName = ({ label }: { lat: number; lon: number; label?: string }) =>
  label?.trim() || "Ubicación elegida";

/** El destacado se mantiene mientras siga llegando, salvo que otro esté al menos 1 km más cerca. */
export function pickFeatured(aircraft: Aircraft[], previous: string | null): Aircraft | undefined {
  const nearest = aircraft[0];
  const current = aircraft.find((a) => a.icao === previous);
  return current && current.distance_km - nearest.distance_km < 1 ? current : nearest;
}

export const operatorOf = (a: Aircraft) => /^([A-Z]{3})\d/.exec(a.callsign ?? "")?.[1] ?? null;

export function airlineName(a: Aircraft): string | null {
  const code = operatorOf(a);
  return code ? ((airlines as Record<string, string>)[code] ?? a.airline ?? null) : null;
}

/** Catálogo por código; si no, la descripción de la fuente; si no, el código. */
export function modelName(a: Aircraft): string | null {
  const known = a.model ? (models as Record<string, string>)[a.model] : undefined;
  if (known) return known;
  const described = a.model_name?.replace(/^[A-Z]{4,}(?= )/, (maker) => maker[0] + maker.slice(1).toLowerCase());
  return described || a.model || null;
}

export const nameOf = (a: Aircraft) => a.callsign || a.registration || a.icao.toUpperCase();
export const titleOf = (a: Aircraft) => modelName(a) ?? nameOf(a);
/** Indicativo y matrícula, sin repetir lo que ya es el título. */
export const identity = (a: Aircraft) =>
  [...new Set([a.callsign, a.registration])].filter((id) => id && id !== titleOf(a)).join(" · ");
