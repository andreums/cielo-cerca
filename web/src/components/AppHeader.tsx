import { List, Map as MapIcon, Maximize, Minimize, Minimize2, Settings } from "lucide-react";
import { placeName, type Config } from "../lib";
import type { useFullscreen } from "../useFullscreen";
import type { Status } from "../useNearby";
import { ConnectionStatus } from "./ConnectionStatus";

export function AppHeader({ config, status, updating, capturedAt, fullscreen, gallery, map, onMap, onSettings, onExitGallery }: {
  config: Config;
  status: Status;
  updating: boolean;
  capturedAt: string | null;
  fullscreen: ReturnType<typeof useFullscreen>;
  gallery: boolean;
  map: boolean;
  onMap: () => void;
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
        {!gallery && (
          <button className="icon" onClick={onMap} aria-label={map ? "Ver panel" : "Ver mapa"}>
            {map ? <List /> : <MapIcon />}
          </button>
        )}
        {gallery && <button className="icon" onClick={onExitGallery} aria-label="Salir de Gallery"><Minimize2 /></button>}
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
