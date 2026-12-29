import { useEffect, useState, type ReactNode } from "react";

/** Gallery: los botones se ocultan a los 5 s y vuelven con cualquier toque, tecla o foco. */
export function FullscreenPanel({ mode, onExit, children }: { mode: string; onExit: () => void; children: ReactNode }) {
  const [idle, setIdle] = useState(false);
  const active = mode === "gallery";
  useEffect(() => {
    if (!active) return setIdle(false);
    let timer = 0;
    const wake = () => {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), 5000);
    };
    const key = (e: KeyboardEvent) => {
      wake();
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) onExit();
    };
    const events = ["pointerdown", "pointermove", "focusin"] as const;
    events.forEach((name) => addEventListener(name, wake));
    addEventListener("keydown", key);
    wake();
    return () => {
      window.clearTimeout(timer);
      events.forEach((name) => removeEventListener(name, wake));
      removeEventListener("keydown", key);
    };
  }, [active, onExit]);
  return <main className="panel" data-mode={mode} data-idle={active && idle}>{children}</main>;
}
