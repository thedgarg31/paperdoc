import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./app/App";
import "./styles/index.css";

const basename = import.meta.env.BASE_URL.replace(/\/$/, "") || "";

// Restore deep links when a static host served 404.html instead of the SPA
const saved = sessionStorage.getItem("paperdoc-redirect");
if (saved) {
  sessionStorage.removeItem("paperdoc-redirect");
  const target = saved.startsWith("http") || saved.startsWith(basename)
    ? saved
    : `${basename}${saved.startsWith("/") ? saved : `/${saved}`}`;
  if (target !== window.location.pathname + window.location.search + window.location.hash) {
    window.history.replaceState(null, "", target);
  }
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter basename={basename || undefined}>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
