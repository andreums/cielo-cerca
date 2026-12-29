import { Download, MapPin } from "lucide-react";
import { coordinate, placeName, RADII, type Config } from "../lib";
import { TEXT_SIZES, type Prefs } from "../prefs";
import { DisplayModePicker, ThemePicker } from "./Pickers";
import { Sheet } from "./Sheet";

export function SettingsSheet({ config, prefs, canInstall, onPrefs, onConfig, onLocation, onInstall, onClose }: {
  config: Config;
  prefs: Prefs;
  canInstall: boolean;
  onPrefs: (patch: Partial<Prefs>) => void;
  onConfig: (config: Config) => void;
  onLocation: () => void;
  onInstall: () => void;
  onClose: () => void;
}) {
  const toggle = (key: "others" | "routes", text: string) => (
    <label className="switch">
      <span>{text}</span>
      <input type="checkbox" role="switch" checked={prefs[key]} onChange={(e) => onPrefs({ [key]: e.target.checked })} />
    </label>
  );
  return (
    <Sheet title="Configuración" onClose={onClose}>
      <section>
        <h3>Ubicación</h3>
        <button className="row" onClick={onLocation}>
          <MapPin />
          <span><strong>{placeName(config)}</strong><span>{coordinate(config.lat)}, {coordinate(config.lon)}</span></span>
          <span className="action">Cambiar</span>
        </button>
      </section>
      <fieldset className="segmented">
        <legend>Radio de búsqueda</legend>
        {RADII.map((nm) => (
          <label key={nm}>
            <input type="radio" name="radius" checked={config.radius === nm} onChange={() => onConfig({ ...config, radius: nm })} />
            <span>{nm} NM</span>
          </label>
        ))}
      </fieldset>
      <ThemePicker value={prefs.theme} onChange={(theme) => onPrefs({ theme })} />
      <DisplayModePicker value={prefs.mode} onChange={(mode) => onPrefs({ mode })} />
      <fieldset className="segmented">
        <legend>Unidades</legend>
        {([["metric", "Métricas"], ["aviation", "Aeronáuticas"]] as const).map(([id, text]) => (
          <label key={id}>
            <input type="radio" name="units" checked={prefs.units === id} onChange={() => onPrefs({ units: id })} />
            <span>{text}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className="segmented">
        <legend>Tamaño del texto</legend>
        {TEXT_SIZES.map(([id, text]) => (
          <label key={id}>
            <input type="radio" name="text" checked={prefs.text === id} onChange={() => onPrefs({ text: id })} />
            <span>{text}</span>
          </label>
        ))}
      </fieldset>
      <section>
        {toggle("others", "Mostrar otros aviones")}
        {toggle("routes", "Mostrar rutas")}
      </section>
      {canInstall && <button className="row" onClick={onInstall}><Download /><span><strong>Instalar la aplicación</strong></span></button>}
      <section className="credits">
        <h3>Fuentes y licencias</h3>
        <p>
          Aviones: <a href="https://adsb.fi" target="_blank" rel="noreferrer">adsb.fi</a>, uso personal. Rutas y aerolíneas:{" "}
          <a href="https://www.adsbdb.com" target="_blank" rel="noreferrer">adsbdb</a>, con datos de David J. Taylor y Jim Mason.
          Logotipos: <a href="https://github.com/soaring-symbols/soaring-symbols" target="_blank" rel="noreferrer">soaring-symbols</a>;
          son marcas de cada aerolínea. Lugares: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© colaboradores de OpenStreetMap</a>.
          Tipografía Geist (OFL) e iconos Lucide (ISC).
        </p>
      </section>
    </Sheet>
  );
}
