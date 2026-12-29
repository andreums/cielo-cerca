import { PlaneTakeoff, Radar, WifiOff } from "lucide-react";
import { placeName, type Config } from "../lib";

export const LoadingState = ({ config }: { config: Config }) => (
  <section className="message">
    <Radar />
    <h1>Consultando el cielo</h1>
    <p>{placeName(config)}, en {config.radius}&nbsp;NM.</p>
  </section>
);

export const EmptyState = ({ config, onRadius }: { config: Config; onRadius: () => void }) => (
  <section className="message">
    <PlaneTakeoff />
    <h1>Sin aviones detectados</h1>
    <p>Los receptores no ven ninguno en vuelo en {config.radius}&nbsp;NM.</p>
    <button className="primary" onClick={onRadius}>Cambiar radio</button>
  </section>
);

export const ErrorState = ({ onRetry, onLocation }: { onRetry: () => void; onLocation: () => void }) => (
  <section className="message">
    <WifiOff />
    <h1>No se pudieron actualizar los aviones</h1>
    <div className="buttons">
      <button className="primary" onClick={onRetry}>Reintentar</button>
      <button onClick={onLocation}>Cambiar ubicación</button>
    </div>
  </section>
);
