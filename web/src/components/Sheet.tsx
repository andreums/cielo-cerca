import { X } from "lucide-react";
import { useId, useLayoutEffect, useRef, type ReactNode } from "react";

/** Hoja inferior sobre <dialog>: Esc, foco atrapado y foco devuelto los pone el navegador. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  // Layout: cerrar antes de salir del DOM, para que el navegador devuelva el foco.
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog ref={dialog} className="sheet" aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === dialog.current) onClose(); }}>
      <div className="sheet-body">
        <header>
          <h2 id={id}>{title}</h2>
          <button className="icon" onClick={onClose} aria-label="Cerrar"><X /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
