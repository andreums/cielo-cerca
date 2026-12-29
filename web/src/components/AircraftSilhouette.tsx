import catalog from "../data/silhouettes.json";
import type { Aircraft } from "../lib";

// Incluidas en el paquete: no hay descarga que pueda fallar y dejar el hueco vacío.
const files = import.meta.glob<string>("../aircraft/*.svg", { query: "?raw", import: "default", eager: true });
const exact: Record<string, string> = catalog.exact;
const family: Record<string, string> = catalog.family;
const category: Record<string, string> = catalog.category;

/** Exacta, de la familia, por categoría (helicóptero, ligero) o reactor genérico. */
export function silhouetteOf({ model, category: kind }: Aircraft): string {
  const code = model ?? "";
  if (Object.hasOwn(exact, code)) return exact[code];
  if (Object.hasOwn(family, code)) return family[code];
  return category[kind ?? ""] ?? catalog.fallback;
}

/** Adorno: el modelo va escrito al lado y nunca se deduce del dibujo. */
export function AircraftSilhouette({ plane }: { plane: Aircraft }) {
  const name = silhouetteOf(plane);
  return <span className="silhouette" data-shape={name} aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: files[`../aircraft/${name}.svg`] }} />;
}
