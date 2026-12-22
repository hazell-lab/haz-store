import { defineConfig, devices } from "@playwright/test";

const PORT = 4174;
// the same shop, built to use its server, and that server
const SERVER_SHOP = "http://localhost:4175";
const API = "http://localhost:8788";
const WITH_SERVER = ["server.spec.ts", "account.spec.ts"];
// on ci, playwright downloads its own chromium; locally the installed chrome is used
const channel = process.env.CI ? undefined : "chrome";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL: "http://localhost:" + PORT,
    trace: "retain-on-failure",
    // a service worker answers requests before the tests can delay them, only offline.spec.ts lets it run
    serviceWorkers: "block",
  },
  projects: [
    { name: "desktop", testIgnore: WITH_SERVER, use: { ...devices["Desktop Chrome"], channel } },
    { name: "mobile", testIgnore: WITH_SERVER, use: { ...devices["Pixel 7"], channel } },
    { name: "server", testMatch: WITH_SERVER, use: { ...devices["Desktop Chrome"], channel, baseURL: SERVER_SHOP } },
  ],
  // tests run against the production build
  webServer: [
    {
      command: "npm run build && npm run preview -- --port " + PORT + " --strictPort",
      url: "http://localhost:" + PORT,
      reuseExistingServer: !process.env.CI,
      timeout: 120000,
    },
    {
      command:
        "node server/wrangler.mjs d1 migrations apply haz-store --local -c server/wrangler.jsonc --persist-to .wrangler/e2e && " +
        "node server/wrangler.mjs dev -c server/wrangler.jsonc --persist-to .wrangler/e2e --port 8788 --test-scheduled --var ALLOWED_ORIGINS:" +
        SERVER_SHOP,
      url: API + "/stock",
      reuseExistingServer: !process.env.CI,
      timeout: 120000,
      env: { WRANGLER_SEND_METRICS: "false" },
    },
    // vite allows one preview per project unless told otherwise, this one serves another folder on another port
    {
      command:
        "npx vite build --outDir .wrangler/site --emptyOutDir && npx vite preview --outDir .wrangler/site --port 4175 --strictPort --bypass-lock",
      url: SERVER_SHOP,
      reuseExistingServer: !process.env.CI,
      timeout: 120000,
      env: { VITE_API_URL: API },
    },
  ],
});
