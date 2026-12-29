import { lazy, Suspense, useCallback, useState } from "react";
import { AircraftDetail } from "./components/AircraftDetail";
import { AircraftHero } from "./components/AircraftHero";
import { AppHeader } from "./components/AppHeader";
import { FullscreenPanel } from "./components/FullscreenPanel";
import { NearbyAircraftList } from "./components/NearbyAircraftList";
import { Radar } from "./components/Radar";
import { EmptyState, ErrorState, LoadingState } from "./components/States";
import { nameOf, titleOf, type Aircraft, type Config } from "./lib";
import type { Prefs } from "./prefs";
import { distance } from "./units";
import { useFullscreen, useWakeLock } from "./useFullscreen";
import { useNearby, type Status } from "./useNearby";

// Leaflet y las teselas solo se piden si alguien abre el mapa.
const MapView = lazy(() => import("./components/MapView"));

const ANNOUNCE: Record<Status, string> = {
  loading: "Consultando el cielo",
  fresh: "Aviones detectados",
  empty: "Sin aviones detectados",
  previous: "Datos anteriores: no se han podido actualizar",
  error: "No se pudieron actualizar los aviones",
};

export function Panel({ config, prefs, onPrefs, onSettings, onLocation, onExitGallery }: {
  config: Config;
  prefs: Prefs;
  onPrefs: (patch: Partial<Prefs>) => void;
  onSettings: () => void;
  onLocation: () => void;
  onExitGallery: () => void;
}) {
  const { status, updating, capture, retry } = useNearby(config);
  const fullscreen = useFullscreen();
  const [selected, setSelected] = useState<Aircraft | null>(null);
  const gallery = prefs.mode === "gallery";
  useWakeLock(gallery || prefs.mode === "radar" || fullscreen.on);
  const exit = useCallback(() => onExitGallery(), [onExitGallery]);

  const planes = capture?.data.aircraft ?? [];
  const featured = planes.find((p) => p.icao === capture?.featured) ?? planes[0];
  const others = planes.filter((p) => p !== featured).slice(0, prefs.mode === "compact" ? 8 : 3);

  return (
    <FullscreenPanel mode={prefs.mode} onExit={exit}>
      <AppHeader config={config} status={status} updating={updating} capturedAt={capture?.data.captured_at ?? null}
        fullscreen={fullscreen} gallery={gallery} onSettings={onSettings} onExitGallery={onExitGallery}
        mode={prefs.mode} onMode={(mode) => onPrefs({ mode })} />
      <p className="sr" role="status">{ANNOUNCE[status]}</p>

      {prefs.mode === "map" || prefs.mode === "radar" ? (
        <div className="chart">
          {prefs.mode === "radar" ? <Radar config={config} planes={planes} featured={featured} prefs={prefs} onSelect={setSelected} /> : <Suspense fallback={<p className="caption">Cargando el mapa…</p>}>
            <MapView config={config} planes={planes} featured={featured} prefs={prefs}
              onLayer={(map) => onPrefs({ map })} onSelect={setSelected} />
          </Suspense>}
          {featured ? (
            <button className="chart-card" onClick={() => setSelected(featured)} aria-haspopup="dialog">
              <span><strong>{titleOf(featured)}</strong>
                <span>{[nameOf(featured), featured.route && prefs.routes && `${featured.route.origin.code} → ${featured.route.destination.code}`].filter(Boolean).join(" · ")}</span></span>
              <span className="far">{distance(featured.distance_km, prefs.units).value}<small> {distance(featured.distance_km, prefs.units).unit}</small></span>
            </button>
          ) : status === "error" ? <button className="primary" onClick={retry}>Reintentar</button>
            : <p className="caption">{status === "empty" ? "Sin aviones detectados" : "Consultando el cielo…"}</p>}
        </div>
      ) : featured ? (
        <div className={prefs.others ? "traffic" : "traffic alone"}>
          <AircraftHero key={featured.icao} plane={featured} prefs={prefs} />
          {!gallery && prefs.others && others.length > 0 && <NearbyAircraftList planes={others} prefs={prefs} onSelect={setSelected} />}
        </div>
      ) : status === "error" ? <ErrorState onRetry={retry} onLocation={onLocation} />
        : status === "empty" ? <EmptyState config={config} onRadius={onSettings} />
        : <LoadingState config={config} />}

      <footer>
        {capture && <>Datos de <a href={capture.data.source.url} rel="noreferrer" target="_blank">{capture.data.source.name}</a>. </>}
        Distancia horizontal; no indica que el avión pase por encima.
      </footer>
      {selected && <AircraftDetail selected={selected} planes={planes} status={status} capturedAt={capture?.data.captured_at ?? null} prefs={prefs} onClose={() => setSelected(null)} />}
    </FullscreenPanel>
  );
}
