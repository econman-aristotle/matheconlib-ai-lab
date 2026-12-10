import { defineConfig } from "@playwright/test";
import { fileURLToPath } from "node:url";

const port = process.env.ATLAS_TEST_PORT || "4191";
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testMatch: "*.spec.mjs",
  use: {
    baseURL,
    locale: "en-US",
    serviceWorkers: "block",
    actionTimeout: 8000,
    // Exercise the SVG tract map without a GPU or remote imagery.
    launchOptions: { args: ["--disable-webgl"] },
  },
  webServer: {
    command: "npm run build && npm run preview",
    cwd: fileURLToPath(new URL("../../", import.meta.url)),
    env: { PORT: port },
    url: baseURL,
    reuseExistingServer: false,
  },
});
