import { Link, useLocation } from 'react-router-dom';

export default function Navbar({ roomCode }) {
  const { pathname } = useLocation();
  const showRoom = /\/board\//.test(pathname) || pathname.startsWith('/admin');
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-black/40 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <span className="text-xl font-display uppercase tracking-widest text-dh-secondary drop-shadow">DigiHunt</span>
          <span className="hidden text-sm font-display uppercase tracking-widest text-dh-primary sm:inline">Racing</span>
        </Link>

        {showRoom && roomCode ? (
          <div className="rounded-md bg-dh-card px-3 py-1 text-sm font-mono uppercase tracking-widest text-white shadow-card">
            Room: <span className="text-dh-secondary">{roomCode}</span>
          </div>
        ) : (
          <nav className="flex items-center gap-4 text-sm text-white/80">
            <Link to="/play" className="hover:text-white">🎮 Play</Link>
            <Link to="/admin" className="hover:text-white">⚙️ Admin</Link>
            <Link to="/scoreboard" className="hover:text-white">🏆 Scoreboard</Link>
          </nav>
        )}
      </div>
    </header>
  );
}
