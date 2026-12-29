import { useEffect, useRef } from "react";
import { MY_PLACE } from "./lib";

export interface Found { name: string; detail: string; lat: number; lon: number }

async function get<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}

export const searchPlaces = (text: string) =>
  get<{ results: Found[] }>(`/api/place/search?q=${encodeURIComponent(text)}`).then((body) => body.results);

/** Pone nombre de municipio a un punto que no lo tiene. No pisa el que haya escrito la persona. */
export function usePlaceName<T extends { lat: number; lon: number; label?: string }>(place: T | null, apply: (named: T) => void) {
  const latest = useRef({ place, apply });
  latest.current = { place, apply };
  const unnamed = Boolean(place) && (!place!.label || place!.label === MY_PLACE);

  useEffect(() => {
    if (!unnamed) return;
    let alive = true;
    const { lat, lon } = latest.current.place!;
    get<{ name?: string | null }>(`/api/place?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`)
      .then(({ name }) => { if (alive && name) latest.current.apply({ ...latest.current.place!, label: name }); })
      .catch(() => {});
    return () => { alive = false; };
  }, [unnamed, place?.lat, place?.lon]);
}
