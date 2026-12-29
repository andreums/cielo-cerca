import { useEffect, useRef, useState } from "react";

interface InstallEvent extends Event { prompt(): Promise<unknown> }

// El navegador lo lanza una vez, a veces antes de que exista el panel.
let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();
addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferred = event as InstallEvent;
  listeners.forEach((l) => l());
});
addEventListener("appinstalled", () => { deferred = null; listeners.forEach((l) => l()); });

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const installed = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

export function useInstall() {
  const [, setVersion] = useState(0);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const changed = () => setVersion((v) => v + 1);
    listeners.add(changed);
    changed();
    return () => { listeners.delete(changed); };
  }, []);
  const manual = !deferred && isIos();
  return { available: !installed() && (deferred !== null || manual), manual, shown, open: () => setShown(true), close: () => setShown(false) };
}

export function Install({ install }: { install: ReturnType<typeof useInstall> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (install.shown) dialog.current?.showModal?.();
    else dialog.current?.close();
  }, [install.shown]);

  async function accept() {
    const event = deferred;
    deferred = null;
    install.close();
    await event?.prompt();
  }

  return (
    <dialog ref={dialog} aria-labelledby="install-title" onClose={install.close}>
      <h2 id="install-title">Instalar Cielo cerca</h2>
      {install.manual
        ? <p>En Safari, toca Compartir y después «Añadir a pantalla de inicio».</p>
        : <p>Se abrirá como una app, desde tu pantalla de inicio.</p>}
      <div className="actions">
        {!install.manual && <button className="primary" onClick={accept}>Instalar</button>}
        <button onClick={install.close}>Ahora no</button>
      </div>
    </dialog>
  );
}
