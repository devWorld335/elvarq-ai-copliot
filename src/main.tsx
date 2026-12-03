import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { startLive } from "./lib/live";
import "./index.css";

startLive();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
