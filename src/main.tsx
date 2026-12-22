import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
// self-hosted fonts (no google fonts request):
// schibsted grotesk for the interface and headings, literata for editorial text
import "@fontsource-variable/schibsted-grotesk/wght.css";
import "@fontsource-variable/literata/wght.css";
import "./styles/index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
