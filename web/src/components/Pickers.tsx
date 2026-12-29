import { MODES, THEMES, type Prefs } from "../prefs";

function Choices<T extends string>({ legend, name, options, value, onChange, preview }: {
  legend: string;
  name: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
  preview: (id: T) => React.ReactNode;
}) {
  return (
    <fieldset className={`choices ${name}`}>
      <legend>{legend}</legend>
      {options.map(([id, text]) => (
        <label key={id}>
          <input type="radio" name={name} checked={value === id} onChange={() => onChange(id)} />
          {preview(id)}
          <span>{text}</span>
        </label>
      ))}
    </fieldset>
  );
}

/** Cada muestra lleva su propio data-theme: enseña los colores de verdad. */
const swatch = (theme: string) => (
  <span className="swatch" data-theme={theme} aria-hidden="true"><b>Aa</b><i /></span>
);

export function ThemePicker({ value, onChange }: { value: Prefs["theme"]; onChange: (theme: Prefs["theme"]) => void }) {
  return <Choices legend="Tema" name="theme" options={THEMES} value={value} onChange={onChange}
    preview={(id) => id === "auto"
      ? <span className="pair" aria-hidden="true">{swatch("daylight")}{swatch("midnight")}</span>
      : swatch(id)} />;
}

export function DisplayModePicker({ value, onChange }: { value: Prefs["mode"]; onChange: (mode: Prefs["mode"]) => void }) {
  return <Choices legend="Modo de visualización" name="mode" options={MODES} value={value} onChange={onChange}
    preview={(id) => <span className={`layout ${id}`} aria-hidden="true"><i /><i /><i /></span>} />;
}
