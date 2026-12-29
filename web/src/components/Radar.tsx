import { useLayoutEffect, useRef } from "react";
import { airlineName, nameOf, titleOf, type Aircraft, type Config } from "../lib";
import type { Prefs } from "../prefs";
import { distance, side } from "../units";

const R = 100; // radio del círculo exterior, en unidades del dibujo
const SWEEP_S = 6; // una vuelta del barrido; la misma cifra que en el CSS
const PLANE = "M0-9c.8 0 1.3.9 1.3 2.1v4.400l7.400 4.3v1.700l-7.4-2.3v4.900l2 1.600V8L0 7.100-3.300 8V6.7l2-1.600V.2l-7.4 2.300V.8l7.400-4.300v-3.400C-1.300-8.100-.8-9 0-9z";

const describe = (plane: Aircraft, prefs: Prefs) => {
  const { value, unit } = distance(plane.distance_km, prefs.units);
  return [titleOf(plane), airlineName(plane), nameOf(plane), `${value} ${unit}`, side(plane)]
    .filter((part, i, all) => part && all.indexOf(part) === i).join(" · ");
};

/** Norte arriba, tú en el centro. Solo usa distancia y dirección: no pide nada fuera. */
export function Radar({ config, planes, featured, prefs, onSelect }: {
  config: Config;
  planes: Aircraft[];
  featured?: Aircraft;
  prefs: Prefs;
  onSelect: (plane: Aircraft) => void;
}) {
  const reach = config.radius * 1.852;
  const svg = useRef<SVGSVGElement>(null);
  // Orden fijo en el DOM: si un nodo cambia de sitio pierde la transición y reinicia su animación.
  const blips = [...planes].sort((a, b) => a.icao.localeCompare(b.icao));
  // Todos los relojes empiezan en el mismo instante para que el eco siga al barrido,
  // aunque el avión haya aparecido más tarde.
  useLayoutEffect(() => {
    for (const animation of svg.current?.getAnimations?.({ subtree: true }) ?? []) {
      const name = (animation as CSSAnimation).animationName;
      if (name === "sweep" || name === "echo") animation.startTime = 0;
    }
  });
  const place = (plane: Aircraft) => {
    const angle = ((plane.bearing_deg ?? 0) * Math.PI) / 180;
    const far = Math.min(1, plane.distance_km / reach) * R;
    return `translate(${(far * Math.sin(angle)).toFixed(2)}px, ${(-far * Math.cos(angle)).toFixed(2)}px)`;
  };
  return (
    <svg ref={svg} className="radar" viewBox="-112 -112 224 224" role="group" aria-label="Radar de aviones cercanos">
      <circle className="face" r={R} />
      {[1, 2, 3, 4].map((ring) => {
        const { value, unit } = distance((reach * ring) / 4, prefs.units);
        return (
          <g key={ring} aria-hidden="true">
            <circle className="ring" r={(R * ring) / 4} />
            {ring % 2 === 0 && <text className="scale" x="3" y={-(R * ring) / 4 + 8}>{value.replace(/,0$/, "")} {unit}</text>}
          </g>
        );
      })}
      <path className="ring" d={`M${-R} 0H${R}M0 ${-R}V${R}`} />
      {([["N", 0, -106], ["E", 106, 0], ["S", 0, 106], ["O", -106, 0]] as const).map(([letter, x, y]) => (
        <text key={letter} className="cardinal" x={x} y={y} aria-hidden="true">{letter}</text>
      ))}
      <g className="sweep" aria-hidden="true">
        {/* Estela: sectores cada vez más tenues por detrás de la línea. */}
        {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d="M0 0L0-100A100 100 0 0 0-17.36-98.480Z" transform={`rotate(${-i * 10})`} opacity={0.16 - i * 0.025} />)}
        <line y2={-R} />
      </g>
      <circle className="me" r="3" />
      {blips.map((plane) => {
        const isFeatured = plane.icao === featured?.icao;
        return (
          <g key={plane.icao} className={isFeatured ? "blip featured" : "blip"} role="button" tabIndex={0}
            aria-label={describe(plane, prefs)} aria-haspopup="dialog"
            style={{ transform: place(plane) }}
            onClick={() => onSelect(plane)}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(plane); } }}>
            <circle className="hit" r="12" />
            {/* El eco se enciende cuando el barrido pasa por su dirección. */}
            <circle className="echo" r="9" style={{ animationDelay: `${(((plane.bearing_deg ?? 0) / 360) * SWEEP_S - SWEEP_S).toFixed(2)}s` }} />
            <path d={PLANE} style={{ transform: `rotate(${plane.track_deg ?? 0}deg)` }} />
          </g>
        );
      })}
      {/* Encima de todos, para que otro avión no tape el indicativo. */}
      {featured && <g key={featured.icao} className="tag" aria-hidden="true" style={{ transform: place(featured) }}><text y="20">{nameOf(featured)}</text></g>}
    </svg>
  );
}
