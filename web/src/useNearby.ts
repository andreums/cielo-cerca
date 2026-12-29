import { useCallback, useEffect, useRef, useState } from "react";
import { pickFeatured, STALE_LIMIT_S, type Config, type Nearby } from "./lib";

interface Capture { data: Nearby; receivedPerf: number; receivedWall: number; featured: string | null }

/** Antigüedad sin fiarse de la hora del dispositivo: la del servidor más lo transcurrido aquí. */
const ageOf = (c: Capture) =>
  c.data.age_s + Math.max(performance.now() - c.receivedPerf, Date.now() - c.receivedWall) / 1000;

export type Status = "loading" | "fresh" | "empty" | "previous" | "error";

/** Una instancia por configuración: al cambiarla, React la desmonta y la respuesta pendiente se descarta. */
export function useNearby({ lat, lon, radius }: Config) {
  const [capture, setCapture] = useState<Capture | null>(null);
  const [failed, setFailed] = useState(false);
  const [, setTick] = useState(0);
  const run = useRef<() => void>(() => {});
  const refresh = useRef(15);

  useEffect(() => {
    let timer = 0;
    let pending: AbortController | null = null;
    let alive = true;

    async function load() {
      window.clearTimeout(timer);
      if (pending || !alive || document.hidden) return;
      pending = new AbortController();
      const timeout = window.setTimeout(() => pending?.abort(), 10_000);
      try {
        const response = await fetch(`/api/aircraft/nearby?lat=${lat}&lon=${lon}&radius_nm=${radius}`, {
          signal: pending.signal, cache: "no-store",
        });
        if (!response.ok) throw new Error(String(response.status));
        const data: Nearby = await response.json();
        if (!alive) return;
        refresh.current = data.refresh_s;
        setCapture((old) => ({
          data,
          receivedPerf: performance.now(),
          receivedWall: Date.now(),
          featured: pickFeatured(data.aircraft, old?.featured ?? null)?.icao ?? null,
        }));
        setFailed(false);
      } catch {
        if (alive) setFailed(true);
      } finally {
        window.clearTimeout(timeout);
        pending = null;
        if (alive) timer = window.setTimeout(load, refresh.current * 1000);
      }
    }

    run.current = load;
    const resume = () => { if (!document.hidden) { setTick((n) => n + 1); load(); } };
    const clock = window.setInterval(() => setTick((n) => n + 1), 1000);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("focus", resume);
    window.addEventListener("online", resume);
    load();
    return () => {
      alive = false;
      pending?.abort();
      window.clearTimeout(timer);
      window.clearInterval(clock);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("focus", resume);
      window.removeEventListener("online", resume);
    };
  }, [lat, lon, radius]);

  const retry = useCallback(() => { setFailed(false); run.current(); }, []);

  // Una captura de más de 60 s no se enseña, haya fallado algo o no.
  const usable = capture && ageOf(capture) <= STALE_LIMIT_S ? capture : null;
  const hasTraffic = Boolean(usable?.data.aircraft.length);
  // «Datos anteriores» solo tras un fallo.
  const status: Status = failed ? (hasTraffic ? "previous" : "error")
    : usable ? (hasTraffic ? "fresh" : "empty")
    : "loading";
  const updating = status === "fresh" && usable !== null && ageOf(usable) > refresh.current * 2;
  return { status, updating, capture: status === "error" ? null : usable, retry };
}
