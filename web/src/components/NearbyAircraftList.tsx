import { airlineName, nameOf, titleOf, type Aircraft } from "../lib";
import type { Prefs } from "../prefs";
import { distance } from "../units";
import { AircraftSilhouette } from "./AircraftSilhouette";

export function NearbyAircraftList({ planes, prefs, onSelect }: {
  planes: Aircraft[];
  prefs: Prefs;
  onSelect: (plane: Aircraft) => void;
}) {
  return (
    <section className="nearby" aria-labelledby="others">
      <h2 id="others">Otros aviones</h2>
      <ul>
        {planes.map((plane) => {
          const { value, unit } = distance(plane.distance_km, prefs.units);
          const airline = airlineName(plane);
          const title = titleOf(plane), name = nameOf(plane);
          return (
            <li key={plane.icao}>
              <button onClick={() => onSelect(plane)} aria-haspopup="dialog">
                <AircraftSilhouette plane={plane} />
                <span className="what">
                  <strong>{title}</strong>
                  <span>{[airline, name === title ? null : name].filter(Boolean).join(" · ")}</span>
                  {prefs.routes && plane.route && <span>{plane.route.origin.code} → {plane.route.destination.code}</span>}
                </span>
                <span className="far">{value}<small> {unit}</small></span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
