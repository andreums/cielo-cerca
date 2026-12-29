import { ArrowDown, ArrowRight, ArrowUp, ArrowUpDown, Gauge, Mountain } from "lucide-react";
import type { ReactNode } from "react";
import type { Aircraft } from "../lib";
import { altitude, climbRate, distance, heading, side, speed, TREND, type Units, type Value } from "../units";

const TREND_ICON = { climbing: <ArrowUp />, descending: <ArrowDown />, level: <ArrowRight /> };

export function Distance({ plane, units }: { plane: Aircraft; units: Units }) {
  const { value, unit } = distance(plane.distance_km, units);
  const towards = side(plane);
  return (
    <p className="distance">
      <span className="figure">{value}<small> {unit}</small></span>
      <span className="caption">de distancia horizontal{towards && <> · {towards}</>}</span>
    </p>
  );
}

function Metric({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{icon}{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

const Figure = ({ value, unit }: Value) => <>{value}{unit && <small> {unit}</small>}</>;

export function FlightMetrics({ plane, units }: { plane: Aircraft; units: Units }) {
  const course = heading(plane);
  const rate = climbRate(plane.vertical_fpm, units);
  return (
    <div className="metrics">
      <dl>
        <Metric icon={<Mountain />} label="Altitud"><Figure {...altitude(plane.altitude_ft, units)} /></Metric>
        <Metric icon={<Gauge />} label="Velocidad"><Figure {...speed(plane.speed_kmh, units)} /></Metric>
        <Metric icon={<ArrowUpDown />} label="Tendencia">
          {/* La forma ya dice hacia dónde; el color acompaña y el texto queda para lectores de pantalla. */}
          {plane.vertical
            ? <span className={`trend ${plane.vertical}`} title={TREND[plane.vertical]}>{TREND_ICON[plane.vertical]}<span className="sr">{TREND[plane.vertical]}</span></span>
            : "—"}
          {rate && <span className="rate"> <Figure {...rate} /></span>}
        </Metric>
      </dl>
      <p className="caption">Altitud barométrica · velocidad sobre el suelo{course && <> · {course}</>}</p>
    </div>
  );
}
