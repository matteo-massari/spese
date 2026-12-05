import { defineConfig } from "@playwright/test";

// Richiede l'API locale attiva (backend/prova.sh). Il dev server parte da solo se non c'è.
export default defineConfig({
  testDir: "e2e",
  use: { baseURL: "http://localhost:5173" },
  webServer: { command: "npm run dev -- --port 5173 --strictPort", url: "http://localhost:5173", reuseExistingServer: true },
});
