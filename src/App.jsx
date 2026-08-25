import React from "react";
import { Route, Routes, Navigate, useNavigate } from "react-router-dom";
import "./index.css";
import "./css/style.css";
import Home from "./pages/home";
import ScanQr from "./pages/scanQr";
import History from "./pages/history";
import NotFound from "./components/notFound";

function App() {
  return (
    <>
      <Routes>
        <Route exact path="/" element={<Home />} />
        <Route path="/scan" element={<ScanQr />} />
        <Route path="/history" element={<History />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

export default App;
