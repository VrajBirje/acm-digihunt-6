import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Scoreboard from "./pages/Scoreboard";
import Wildcard from "./pages/Wildcard";
import BuzzerQuestions from "./pages/BuzzerQuestions";
import PlayerBuzzer from "./pages/PlayerBuzzer";
import AdminDashboard from "./pages/AdminDashboard";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/board/:roomCode" element={<BuzzerQuestions />} />
        <Route path="/play" element={<PlayerBuzzer />} />
        <Route path="/scoreboard/:roomCode?" element={<Scoreboard />} />
        <Route path="*" element={<Wildcard />} />
      </Routes>
    </Router>
  );
}
