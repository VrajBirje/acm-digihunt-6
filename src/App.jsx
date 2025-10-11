import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Scoreboard from "./pages/Scoreboard";
import Wildcard from "./pages/Wildcard";
import BuzzerQuestions from "./pages/BuzzerQuestions";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/scoreboard" element={<Scoreboard />} />
        <Route path="/wildcard" element={<Wildcard />} />
        <Route path="/buzzer-questions" element={<BuzzerQuestions />} />
      </Routes>
    </Router>
  );
}
