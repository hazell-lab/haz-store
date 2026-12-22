import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { watchInstallOffer } from "./utils/installApp.ts";
// self-hosted fonts (no google fonts request):
// schibsted grotesk for the interface and headings, literata for editorial text
import "@fontsource-variable/schibsted-grotesk/wght.css";
import "@fontsource-variable/literata/wght.css";
import "./styles/index.css";

watchInstallOffer();

// keep a copy of the shop for offline visits, after the page itself has loaded
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(import.meta.env.BASE_URL + "sw.js").catch(() => {
      // the shop still works, it just needs a connection
    });
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
