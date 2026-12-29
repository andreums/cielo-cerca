import { useState } from "react";
import { nameOf, type Aircraft } from "../lib";
import type { Prefs } from "../prefs";
import type { Status } from "../useNearby";
import { AircraftHero } from "./AircraftHero";
import { Sheet } from "./Sheet";

/** Sigue al avión elegido mientras llegue; el destacado del panel no cambia. */
export function AircraftDetail({ selected, planes, status, capturedAt, prefs, onClose }: {
  selected: Aircraft;
  planes: Aircraft[];
  status: Status;
  capturedAt: string | null;
  prefs: Prefs;
  onClose: () => void;
}) {
  const live = planes.find((p) => p.icao === selected.icao);
  const [last, setLast] = useState(selected);
  if (live && live !== last) setLast(live);
  // Un fallo no es que el avión se haya ido.
  const notice = status === "previous" ? `Datos anteriores, de las ${capturedAt && new Date(capturedAt).toLocaleTimeString("es-ES")}.`
    : status === "error" || status === "loading" ? "No se han podido actualizar. Estos son sus últimos datos."
    : live ? null : "Ya no está en el radio. Estos son sus últimos datos.";
  return (
    <Sheet title={`Vuelo ${nameOf(last)}`} onClose={onClose}>
      {notice && <p className="notice" role="status">{notice}</p>}
      <AircraftHero plane={last} prefs={prefs} label="Detalle del avión" />
    </Sheet>
  );
}
