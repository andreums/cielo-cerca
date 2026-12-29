import { useEffect, useRef, useState, type FormEvent } from "react";
import { inRange, MY_PLACE, parseCoordinate, placeName, RADII, type Config, type Radius } from "./lib";
import { searchPlaces, usePlaceName, type Found } from "./places";

type View = "lugar" | "buscar" | "coordenadas" | "sin-ubicacion" | "radio";
interface Place { lat: number; lon: number; label?: string }

export function Configure({ current, onDone, onCancel }: {
  current: Config | null;
  onDone: (config: Config) => void;
  onCancel?: () => void;
}) {
  const [view, setView] = useState<View>("lugar");
  const [place, setPlace] = useState<Place | null>(current);
  const [radius, setRadius] = useState<Radius>(current?.radius ?? 10);
  const [locating, setLocating] = useState(false);
  const [text, setText] = useState({ lat: current ? String(current.lat) : "", lon: current ? String(current.lon) : "" });
  const [label, setLabel] = useState("");
  const [wrong, setWrong] = useState({ lat: false, lon: false });
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const request = useRef(0);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Found[] | "buscando" | "error" | null>(null);
  usePlaceName(view === "radio" ? place : null, setPlace);

  useEffect(() => {
    if (moved.current) heading.current?.focus();
    moved.current = true;
  }, [view]);
  useEffect(() => () => { request.current++; }, []);
  // La primera vez se pide la ubicación sin esperar al botón; si no llega, quedan las demás opciones.
  useEffect(() => { if (!current) locate(true); }, []);

  const show = (next: View) => { request.current++; setLocating(false); setView(next); };
  const choose = (next: Place) => { setPlace(next); show("radio"); };

  function locate(unprompted = false) {
    if (!navigator.geolocation) return unprompted ? undefined : show("sin-ubicacion");
    const mine = ++request.current;
    // Sin respuesta al permiso el botón tiene que seguir disponible.
    if (!unprompted) setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { if (mine === request.current) choose({ lat: coords.latitude, lon: coords.longitude, label: MY_PLACE }); },
      () => { if (mine === request.current && !unprompted) show("sin-ubicacion"); },
      { timeout: 10_000, maximumAge: 60_000 },
    );
  }

  async function search(event: FormEvent) {
    event.preventDefault();
    if (query.trim().length < 3) return;
    const mine = ++request.current;
    setFound("buscando");
    try {
      const results = await searchPlaces(query.trim());
      if (mine === request.current) setFound(results);
    } catch {
      if (mine === request.current) setFound("error");
    }
  }

  function saveCoordinates(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const lat = parseCoordinate(text.lat), lon = parseCoordinate(text.lon);
    const bad = { lat: !inRange(lat, 90), lon: !inRange(lon, 180) };
    setWrong(bad);
    if (bad.lat || bad.lon) {
      (event.currentTarget.elements.namedItem(bad.lat ? "lat" : "lon") as HTMLInputElement).focus();
      return;
    }
    choose({ lat, lon, label: label.trim() || undefined });
  }

  const field = (name: "lat" | "lon", label: string, limit: number, example: string) => (
    <label className="field">
      <span>{label}</span>
      {/* Teclado completo: el decimal del iPhone no tiene signo menos. */}
      <input name={name} value={text[name]} placeholder={`p. ej. ${example}`} autoComplete="off" autoCapitalize="off" spellCheck={false}
        aria-invalid={wrong[name]} aria-describedby={wrong[name] ? `${name}-error` : undefined}
        onChange={(e) => { setText({ ...text, [name]: e.target.value }); setWrong({ ...wrong, [name]: false }); }} />
      {wrong[name] && <span id={`${name}-error`} className="error">Escribe un número entre −{limit} y {limit}.</span>}
    </label>
  );

  return (
    <main className="configure">
      <header className="top">
        <p className="brand">Cielo cerca</p>
        {onCancel && <button className="quiet" onClick={onCancel}>Volver al panel</button>}
      </header>

      {view === "lugar" && (
        <section>
          <h1 ref={heading} tabIndex={-1}>¿Desde dónde miras?</h1>
          <p className="lead">Te enseñamos el avión en vuelo más cercano a ese punto.</p>
          <div className="stack">
            <button className="primary" onClick={() => locate()} disabled={locating}>{locating ? "Buscando tu posición…" : "Usar mi ubicación"}</button>
            <button onClick={() => { setFound(null); show("buscar"); }}>Buscar un lugar</button>
            <button onClick={() => show("coordenadas")}>Introducir coordenadas</button>
          </div>
          <p className="note">Tu ubicación se guarda en este dispositivo. Se envía para buscar aviones y, redondeada a un kilómetro, a OpenStreetMap para poner el nombre del sitio. Si abres el mapa, OpenStreetMap o el IGN sirven las imágenes de la zona.</p>
        </section>
      )}

      {view === "buscar" && (
        <section>
          <h1 ref={heading} tabIndex={-1}>Buscar un lugar</h1>
          <form onSubmit={search} role="search" className="stack">
            <label className="field">
              <span>Municipio o dirección</span>
              <input type="search" value={query} maxLength={80} placeholder="p. ej. Alcalá de Henares" autoComplete="off" onChange={(e) => setQuery(e.target.value)} />
            </label>
            <button className="primary" type="submit" disabled={found === "buscando"}>{found === "buscando" ? "Buscando…" : "Buscar"}</button>
          </form>
          <div className="stack" role="status">
            {found === "error" && <p className="error">No se ha podido buscar. Inténtalo de nuevo.</p>}
            {Array.isArray(found) && found.length === 0 && <p className="note">No hay resultados.</p>}
            {Array.isArray(found) && found.map((result) => (
              <button key={`${result.lat},${result.lon}`} className="result" onClick={() => choose({ lat: result.lat, lon: result.lon, label: result.name })}>
                <strong>{result.name}</strong><span>{result.detail}</span>
              </button>
            ))}
          </div>
          <p className="note">Búsqueda de <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© colaboradores de OpenStreetMap</a></p>
          <button className="quiet" onClick={() => show("lugar")}>Atrás</button>
        </section>
      )}

      {view === "coordenadas" && (
        <section>
          <h1 ref={heading} tabIndex={-1}>Introducir coordenadas</h1>
          <form onSubmit={saveCoordinates} noValidate className="stack">
            {field("lat", "Latitud", 90, "40,42")}
            {field("lon", "Longitud", 180, "−3,70")}
            <label className="field">
              <span>Nombre del lugar (opcional)</span>
              <input value={label} maxLength={30} placeholder="p. ej. Casa" autoComplete="off" onChange={(e) => setLabel(e.target.value)} />
            </label>
            <button className="primary" type="submit">Guardar ubicación</button>
            <button type="button" className="quiet" onClick={() => show("lugar")}>Atrás</button>
          </form>
        </section>
      )}

      {view === "sin-ubicacion" && (
        <section>
          <h1 ref={heading} tabIndex={-1}>Ubicación no disponible</h1>
          <p className="lead">No hemos podido leer tu posición. Puede que el permiso esté denegado.</p>
          <div className="stack">
            <button className="primary" onClick={() => show("coordenadas")}>Introducir coordenadas</button>
            <button className="quiet" onClick={() => show("lugar")}>Atrás</button>
          </div>
        </section>
      )}

      {view === "radio" && place && (
        <section>
          <h1 ref={heading} tabIndex={-1}>¿Hasta qué distancia?</h1>
          <p className="lead">{placeName(place)}</p>
          <form className="stack" onSubmit={(e) => { e.preventDefault(); onDone({ lat: place.lat, lon: place.lon, label: place.label, radius }); }}>
            <fieldset className="radii">
              <legend className="sr">Radio de búsqueda</legend>
              {RADII.map((nm) => (
                <label key={nm}>
                  <input type="radio" name="radius" checked={radius === nm} onChange={() => setRadius(nm)} />
                  <strong>{nm} NM</strong>
                  <span>{Math.round(nm * 1.852)} km</span>
                </label>
              ))}
            </fieldset>
            <button className="primary" type="submit">Ver aviones</button>
            <button type="button" className="quiet" onClick={() => show("lugar")}>Cambiar ubicación</button>
          </form>
        </section>
      )}
    </main>
  );
}
