import { identity, titleOf, type Aircraft } from "../lib";
import type { Prefs } from "../prefs";
import { AircraftSilhouette } from "./AircraftSilhouette";
import { AirlineIdentity } from "./AirlineIdentity";
import { Distance, FlightMetrics } from "./FlightMetrics";
import { FlightRoute } from "./FlightRoute";

/** El mismo componente en los tres modos y en el detalle; la composición la decide el CSS. */
export function AircraftHero({ plane, prefs, label = "Avión más cercano" }: { plane: Aircraft; prefs: Prefs; label?: string }) {
  return (
    <article className="hero" aria-label={label}>
      <header className="who">
        <AirlineIdentity plane={plane} />
        <h1>{titleOf(plane)}</h1>
        <p className="ids">{identity(plane)}</p>
      </header>
      <Distance plane={plane} units={prefs.units} />
      <AircraftSilhouette plane={plane} />
      {prefs.routes && plane.route && <FlightRoute route={plane.route} />}
      <FlightMetrics plane={plane} units={prefs.units} />
    </article>
  );
}
