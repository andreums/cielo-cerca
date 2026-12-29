// Deja un logotipo por código OACI: {destino}/{ICAO}.svg, a partir de soaring-symbols.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";

const [source, target] = process.argv.slice(2);
mkdirSync(target, { recursive: true });
for (const { icao, slug } of JSON.parse(readFileSync(`${source}/airlines.json`, "utf8"))) {
  if (!/^[A-Z]{3}$/.test(icao ?? "") || !/^[a-z0-9-]+$/.test(slug) || existsSync(`${target}/${icao}.svg`)) continue;
  const file = ["logo.svg", "icon.svg"].map((name) => `${source}/airlines/${slug}/${name}`).find(existsSync);
  if (file) writeFileSync(`${target}/${icao}.svg`, crop(readFileSync(file, "utf8")));
  const dark = ["logo-dark.svg", "icon-dark.svg"].map((name) => `${source}/airlines/${slug}/${name}`).find(existsSync);
  if (dark) writeFileSync(`${target}/${icao}-dark.svg`, crop(readFileSync(dark, "utf8")));
}

/** Vienen sobre un lienzo cuadrado: se ajusta el viewBox al dibujo, sin dejar de ser SVG. */
function crop(svg) {
  const box = new Resvg(svg).getBBox();
  if (!box?.width || !box.height) return svg;
  return svg.replace(/viewBox="[^"]*"/, `viewBox="${box.x} ${box.y} ${box.width} ${box.height}"`);
}
