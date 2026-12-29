import { StrictMode, useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { SettingsSheet } from "./components/SettingsSheet";
import { Configure } from "./Configure";
import { Install, useInstall } from "./Install";
import { loadConfig, saveConfig, type Config } from "./lib";
import { Panel } from "./Panel";
import { usePlaceName } from "./places";
import { usePrefs } from "./prefs";
import "./styles.css";

function App() {
  const [config, setConfig] = useState<Config | null>(loadConfig);
  const [url, setUrl] = useState(location.pathname);
  const [prefs, setPrefs] = usePrefs();
  const [settings, setSettings] = useState(false);
  const install = useInstall();

  const go = (next: string, replace = false) => {
    history[replace ? "replaceState" : "pushState"](null, "", next);
    setUrl(next);
  };

  useEffect(() => {
    const onPop = () => setUrl(location.pathname);
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);

  const configure = url === "/configurar" || !config;

  useEffect(() => {
    const wanted = configure ? "/configurar" : "/panel";
    if (url !== wanted) go(wanted, true);
  }, [configure, url]);

  const apply = (next: Config) => { saveConfig(next); setConfig(next); };
  usePlaceName(configure ? null : config, apply);
  const exitGallery = useCallback(() => setPrefs({ mode: "classic" }), [setPrefs]);
  const changeLocation = () => { setSettings(false); go("/configurar"); };

  if (configure) {
    return <Configure current={config} onCancel={config ? () => go("/panel") : undefined}
      onDone={(next) => { apply(next); go("/panel"); }} />;
  }
  return (
    <>
      {/* La clave descarta la captura anterior al cambiar de sitio o de radio; la hoja queda fuera. */}
      <Panel key={`${config.lat},${config.lon},${config.radius}`} config={config} prefs={prefs} onPrefs={setPrefs}
        onSettings={() => setSettings(true)} onLocation={changeLocation} onExitGallery={exitGallery} />
      {settings && (
        <SettingsSheet config={config} prefs={prefs} canInstall={install.available} onPrefs={setPrefs} onConfig={apply}
          onLocation={changeLocation} onInstall={() => { setSettings(false); install.open(); }} onClose={() => setSettings(false)} />
      )}
      <Install install={install} />
    </>
  );
}

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);

if (import.meta.env.PROD && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js");
