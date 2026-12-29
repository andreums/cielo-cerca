import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { airlineName, nameOf, titleOf, type Aircraft, type Config } from "../lib";
import type { Prefs } from "../prefs";
import { distance } from "../units";

const ign = (service: string, layer: string) =>
  `https://www.ign.es/wmts/${service}?service=WMTS&request=GetTile&version=1.0.0&layer=${layer}&style=default&format=image/jpeg`
  + "&tilematrixset=GoogleMapsCompatible&tilematrix={z}&tilerow={y}&tilecol={x}";

const LAYERS = {
  osm: { name: "OpenStreetMap", url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    credit: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>' },
  ign: { name: "Mapa IGN", url: ign("ign-base", "IGNBaseTodo"), credit: "IGN, CC BY 4.0 scne.es" },
  pnoa: { name: "Ortofoto PNOA", url: ign("pnoa-ma", "OI.OrthoimageCoverage"), credit: "PNOA © IGN, CC BY 4.0 scne.es" },
} as const;

// Visto desde arriba y apuntando al norte; el rumbo se aplica girándolo. Sin atributos style: la CSP los bloquea.
const PLANE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5c.9 0 1.5 1 1.5 2.400V9l8.500 5v2l-8.500-2.700V19l2.300 1.800V22L12 21l-3.800 1v-1.2L10.500 19v-5.700L2 16v-2l8.500-5V3.900C10.500 2.500 11.100 1.500 12 1.500z"/></svg>';

const describe = (plane: Aircraft, prefs: Prefs) => {
  const { value, unit } = distance(plane.distance_km, prefs.units);
  return [titleOf(plane), airlineName(plane), nameOf(plane), `${value} ${unit}`]
    .filter((part, i, all) => part && all.indexOf(part) === i).join(" · ");
};

export default function MapView({ config, planes, featured, prefs, onLayer, onSelect }: {
  config: Config;
  planes: Aircraft[];
  featured?: Aircraft;
  prefs: Prefs;
  onLayer: (layer: Prefs["map"]) => void;
  onSelect: (plane: Aircraft) => void;
}) {
  const node = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const markers = useRef(new Map<string, L.Marker>());
  const latest = useRef({ onLayer, onSelect, planes });
  latest.current = { onLayer, onSelect, planes };

  // El encuadre se fija una vez: las actualizaciones mueven los aviones, no el mapa.
  useEffect(() => {
    const here = L.latLng(config.lat, config.lon);
    const radius = config.radius * 1852;
    const view = L.map(node.current!, { zoomSnap: 0.25 }).fitBounds(here.toBounds(radius * 2));
    const layers = Object.entries(LAYERS).map(([id, layer]) =>
      [id, L.tileLayer(layer.url, { attribution: layer.credit, maxZoom: 18, crossOrigin: true })] as const);
    layers.find(([id]) => id === prefs.map)![1].addTo(view);
    L.control.layers(Object.fromEntries(layers.map(([id, tiles]) => [LAYERS[id as Prefs["map"]].name, tiles])),
      undefined, { collapsed: true }).addTo(view);
    view.on("baselayerchange", (e) => {
      const chosen = layers.find(([, tiles]) => tiles === e.layer);
      if (chosen) latest.current.onLayer(chosen[0] as Prefs["map"]);
    });
    L.circle(here, { radius, className: "range", interactive: false }).addTo(view);
    L.circleMarker(here, { radius: 7, className: "me", interactive: false }).addTo(view);
    map.current = view;
    const shown = markers.current;
    return () => { view.remove(); shown.clear(); map.current = null; };
  }, [config.lat, config.lon, config.radius]);

  useEffect(() => {
    const view = map.current!;
    const seen = new Set<string>();
    const container = node.current!;
    container.classList.add("moving");
    const settle = window.setTimeout(() => container.classList.remove("moving"), 1300);
    view.once("zoomstart", () => container.classList.remove("moving"));
    for (const plane of planes) {
      seen.add(plane.icao);
      let marker = markers.current.get(plane.icao);
      if (!marker) {
        const open = () => {
          const current = latest.current.planes.find((p) => p.icao === plane.icao);
          if (current) latest.current.onSelect(current);
        };
        marker = L.marker([plane.lat, plane.lon], {
          icon: L.divIcon({ className: "plane-marker", html: PLANE, iconSize: [44, 44] }),
        }).on("click", open).on("keypress", (e) => {
          const key = (e as L.LeafletKeyboardEvent).originalEvent;
          if (key.key === "Enter") { key.preventDefault(); open(); }
        }).addTo(view);
        markers.current.set(plane.icao, marker);
      }
      marker.setLatLng([plane.lat, plane.lon]);
      marker.setZIndexOffset(plane.icao === featured?.icao ? 1000 : 0);
      const element = marker.getElement()!;
      element.classList.toggle("featured", plane.icao === featured?.icao);
      element.setAttribute("aria-label", describe(plane, prefs));
      element.title = describe(plane, prefs);
      (element.firstElementChild as SVGElement).style.transform = `rotate(${plane.track_deg ?? 0}deg)`;
    }
    for (const [icao, marker] of markers.current) {
      if (!seen.has(icao)) { marker.remove(); markers.current.delete(icao); }
    }
    return () => window.clearTimeout(settle);
  }, [planes, featured?.icao, prefs, config.lat, config.lon, config.radius]);

  return <div ref={node} className="map" role="region" aria-label="Mapa de aviones cercanos" />;
}
