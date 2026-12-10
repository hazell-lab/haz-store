import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
// self-hosted fonts (no google fonts request):
// archivo for the interface, newsreader (with optical sizes) for headings
import "@fontsource-variable/inter-tight/wght.css";
import "./styles/index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
