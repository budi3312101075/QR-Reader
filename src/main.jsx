import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import ThemeProvider from "./utils/ThemeContext";
import App from "./App";
import "react-toastify/dist/ReactToastify.css";
import "sweetalert2/dist/sweetalert2.css";
import { registerSW } from "virtual:pwa-register";

registerSW({ immediate: true });

const isDesktop = import.meta.env.MODE === "desktop";
const Router = isDesktop ? HashRouter : BrowserRouter;

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Router basename={isDesktop ? "/" : "/qr-reader"}>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </Router>
  </React.StrictMode>,
);
