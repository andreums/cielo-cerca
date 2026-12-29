import { useState } from "react";
import { airlineName, operatorOf, type Aircraft } from "../lib";

// La misma marca bajo otro código.
const SAME_BRAND: Record<string, string> = { TVF: "TRA", EJU: "EZY", EZS: "EZY", RUK: "RYR", NSZ: "NOZ", WMT: "WZZ" };
const dark = () => document.documentElement.dataset.theme !== "daylight";

/** Variante para fondo oscuro si la hay; si no, la normal sobre una placa clara; si no hay ninguna, nada. */
function Logo({ code }: { code: string }) {
  const [tried, setTried] = useState(0);
  const sources = dark() ? [`/logos/${code}-dark.svg`, `/logos/${code}.svg`] : [`/logos/${code}.svg`];
  if (tried >= sources.length) return null;
  const src = sources[tried];
  return <img className={src.endsWith("-dark.svg") || !dark() ? "logo" : "logo plate"} src={src} alt=""
    onError={() => setTried(tried + 1)} />;
}

export function AirlineIdentity({ plane }: { plane: Aircraft }) {
  const code = operatorOf(plane);
  const name = airlineName(plane);
  if (!code) return null;
  const brand = SAME_BRAND[code] ?? code;
  return (
    <div className="airline">
      <Logo key={`${brand}-${document.documentElement.dataset.theme}`} code={brand} />
      {name && <p>{name}</p>}
    </div>
  );
}
