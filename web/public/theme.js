// Se ejecuta antes del primer pintado: fija el tema guardado para que no se vea otro antes.
(() => {
  const BACKGROUND = { midnight: "#101B29", daylight: "#F4F6F3", green: "#080F0C", amber: "#100D08", airport: "#111111" };
  const light = matchMedia("(prefers-color-scheme: light)");
  function apply() {
    let prefs = {};
    try { prefs = JSON.parse(localStorage.getItem("cielo:prefs") || "{}") || {}; } catch {}
    const theme = prefs.theme in BACKGROUND ? prefs.theme : light.matches ? "daylight" : "midnight";
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.text = ["small", "large", "xlarge"].includes(prefs.text) ? prefs.text : "normal";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BACKGROUND[theme]);
  }
  apply();
  light.addEventListener("change", apply);
  addEventListener("cielo:prefs", apply);
})();
