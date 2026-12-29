import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  // Chrome instalado: no hay que descargar navegadores. La API siempre va simulada.
  use: { channel: "chrome", baseURL: "http://localhost:4174", locale: "es-ES", serviceWorkers: "block",
    // Sin pantalla de arranque en las pruebas, salvo en la suya.
    contextOptions: { reducedMotion: "reduce" } },
  webServer: { command: "npx vite preview --port 4174 --strictPort", url: "http://localhost:4174", reuseExistingServer: false },
});
