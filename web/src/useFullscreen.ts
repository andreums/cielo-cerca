import { useEffect, useState } from "react";

export function useFullscreen() {
  const [on, setOn] = useState(Boolean(document.fullscreenElement));
  useEffect(() => {
    const changed = () => setOn(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  const toggle = () => (on ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
  return { on, supported: document.fullscreenEnabled, toggle };
}

/** Mientras el panel está de adorno o a pantalla completa, que la pantalla no se apague. */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !navigator.wakeLock) return;
    let lock: WakeLockSentinel | null = null, done = false;
    const acquire = () => {
      if (!document.hidden) navigator.wakeLock.request("screen").then((l) => { if (done) l.release(); else lock = l; }).catch(() => {});
    };
    acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => { done = true; lock?.release(); document.removeEventListener("visibilitychange", acquire); };
  }, [active]);
}
