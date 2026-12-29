import type { Aircraft } from "./lib";

export type Units = "metric" | "aviation";
export interface Value { value: string; unit: string }

const number = (value: number, digits = 0) =>
  value.toLocaleString("es-ES", { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: "always" });
const none: Value = { value: "—", unit: "" };

export const distance = (km: number, units: Units): Value =>
  units === "metric" ? { value: number(km, 1), unit: "km" } : { value: number(km / 1.852, 1), unit: "NM" };

export const altitude = (ft: number | null, units: Units): Value =>
  ft === null ? none : units === "metric" ? { value: number(Math.round(ft * 0.3048 / 10) * 10), unit: "m" } : { value: number(ft), unit: "ft" };

export const speed = (kmh: number | null, units: Units): Value =>
  kmh === null ? none : units === "metric" ? { value: number(kmh), unit: "km/h" } : { value: number(kmh / 1.852), unit: "kt" };

/** Con signo: positivo al subir. */
export const climbRate = (fpm: number | null | undefined, units: Units): Value | null => {
  if (fpm == null) return null;
  const value = units === "metric" ? fpm * 0.00508 : fpm;
  const text = number(Math.abs(value), units === "metric" ? 1 : 0);
  const sign = /[1-9]/.test(text) ? (value > 0 ? "+" : "−") : "";
  return { value: sign + text, unit: units === "metric" ? "m/s" : "ft/min" };
};

const SIDES = ["al norte", "al noreste", "al este", "al sureste", "al sur", "al suroeste", "al oeste", "al noroeste"];
const POINTS = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
const sector = (deg: number) => Math.round(deg / 45) % 8;

/** Dónde está respecto al observador. No confundir con hacia dónde vuela. */
export const side = (a: Aircraft) => (a.bearing_deg == null ? null : SIDES[sector(a.bearing_deg)]);
export const heading = (a: Aircraft) => (a.track_deg == null ? null : `Rumbo\u00a0${a.track_deg}°\u00a0${POINTS[sector(a.track_deg)]}`);

export const TREND = { climbing: "En ascenso", descending: "En descenso", level: "Nivelado" } as const;
