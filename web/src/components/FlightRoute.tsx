import { Plane } from "lucide-react";
import type { Airport } from "../lib";

const Stop = ({ airport }: { airport: Airport }) => (
  <span className="stop"><strong>{airport.code}</strong><span>{airport.city}</span></span>
);

export function FlightRoute({ route }: { route: { origin: Airport; destination: Airport } }) {
  return (
    <section className="route" aria-label={`Ruta probable de ${route.origin.city} a ${route.destination.city}`}>
      <h2>Ruta probable</h2>
      <div className="leg">
        <Stop airport={route.origin} />
        <span className="path" aria-hidden="true"><Plane /></span>
        <Stop airport={route.destination} />
      </div>
    </section>
  );
}
