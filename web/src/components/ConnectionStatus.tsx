import { RefreshCw, TriangleAlert, WifiOff } from "lucide-react";
import type { Status } from "../useNearby";

export function ConnectionStatus({ status, updating, capturedAt }: { status: Status; updating: boolean; capturedAt: string | null }) {
  const time = capturedAt && new Date(capturedAt).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  const [kind, icon, text] =
    status === "previous" ? ["warn", <TriangleAlert />, `Datos anteriores · ${time}`]
    : status === "error" ? ["warn", <WifiOff />, "Sin actualizar"]
    : status === "loading" || updating ? ["wait", <RefreshCw />, updating ? "Actualizando…" : "Conectando…"]
    : ["live", <i />, `Actualizado ${time}`];
  return <p className={`status ${kind}`}>{icon}{text}</p>;
}
