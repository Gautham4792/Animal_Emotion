import { Routes, Route } from "react-router-dom";

import Home from "./pages/home";
import ModelInfo from "./pages/ModelInfo";

function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/info" element={<ModelInfo />} />
    </Routes>
  );
}

export default AppRouter;