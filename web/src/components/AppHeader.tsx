import { List, Map as MapIcon, Maximize, Minimize, Minimize2, Radar as RadarIcon, Settings } from "lucide-react";
import type { Prefs } from "../prefs";
import { placeName, type Config } from "../lib";
import type { useFullscreen } from "../useFullscreen";
import type { Status } from "../useNearby";
import { ConnectionStatus } from "./ConnectionStatus";

export function AppHeader({ config, status, updating, capturedAt, fullscreen, gallery, mode, onMode, onSettings, onExitGallery }: {
  config: Config;
  status: Status;
  updating: boolean;
  capturedAt: string | null;
  fullscreen: ReturnType<typeof useFullscreen>;
  gallery: boolean;
  mode: Prefs["mode"];
  onMode: (mode: Prefs["mode"]) => void;
  onSettings: () => void;
  onExitGallery: () => void;
}) {
  return (
    <header className="bar">
      <img src="/icon.svg" alt="" width="32" height="32" />
      <p className="name"><span aria-hidden="true">Cielo cerca</span></p>
      <span className="sr">Cielo cerca</span>
      <div className="where">
        <p>{placeName(config)} <span>· {config.radius}&nbsp;NM</span></p>
        <ConnectionStatus status={status} updating={updating} capturedAt={capturedAt} />
      </div>
      <div className="actions">
        {gallery && <button className="icon" onClick={onExitGallery} aria-label="Salir de Gallery"><Minimize2 /></button>}
        {/* Cada botón lleva a su vista y, estando en ella, devuelve al panel. */}
        {!gallery && ([["radar", "Ver radar", <RadarIcon />], ["map", "Ver mapa", <MapIcon />]] as const).map(([view, label, icon]) => (
          <button key={view} className="icon" onClick={() => onMode(mode === view ? "classic" : view)} aria-label={mode === view ? "Ver panel" : label}>
            {mode === view ? <List /> : icon}
          </button>
        ))}
        {fullscreen.supported && (
          <button className="icon" onClick={fullscreen.toggle}
            aria-label={fullscreen.on ? "Salir de pantalla completa" : "Pantalla completa"}>
            {fullscreen.on ? <Minimize /> : <Maximize />}
          </button>
        )}
        <button className="icon" onClick={onSettings} aria-label="Configuración" aria-haspopup="dialog"><Settings /></button>
      </div>
    </header>
  );
}
