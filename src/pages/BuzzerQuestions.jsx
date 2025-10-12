import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import ParticleBackground from '../components/ParticleBackground';
import { useSocket } from '../utils/socket';
import { msToClock } from '../utils/time';

export default function BuzzerQuestions() {
  const { roomCode } = useParams();
  const { socket } = useSocket();
  const [players, setPlayers] = useState([]);
  const [question, setQuestion] = useState(null);
  const [buzzes, setBuzzes] = useState([]);

  useEffect(() => {
    if (!socket || !roomCode) return;
    
    // Set up event listeners BEFORE emitting board:join to avoid race conditions
    const onLobby = ({ players }) => setPlayers(players);
    const onStarted = (q) => { setQuestion(q); setBuzzes([]); };
    const onBuzz = ({ buzzes }) => setBuzzes(buzzes);
    const onCleared = () => { setQuestion(null); setBuzzes([]); };
    
    socket.on('lobby:update', onLobby);
    socket.on('question:started', onStarted);
    socket.on('buzz:update', onBuzz);
    socket.on('question:cleared', onCleared);
    
    // Now emit board:join with listeners already in place
    socket.emit('board:join', { roomCode }, (ack) => {
      if (ack?.ok) {
        const s = ack.snapshot || {};
        setPlayers(s.players || []);
        if (s.question) setQuestion(s.question);
        if (s.buzzes) setBuzzes(s.buzzes);
      }
    });
    
    return () => {
      socket.off('lobby:update', onLobby);
      socket.off('question:started', onStarted);
      socket.off('buzz:update', onBuzz);
      socket.off('question:cleared', onCleared);
    };
  }, [socket, roomCode]);

  return (
    <div className="min-h-full">
      <Navbar roomCode={roomCode} />
      <ParticleBackground />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="dh-gradient-header mb-6 rounded-lg px-4 py-3 text-2xl">Board — {roomCode}</h1>
        <div className="grid gap-6 md:grid-cols-5">
          <section className="dh-card p-5 md:col-span-3">
            <h2 className="mb-2 font-display text-lg uppercase tracking-wider text-white/90">Question</h2>
            {question ? (
              <div className="rounded-md bg-black/40 p-4 text-white/90">
                <p className="mb-2 text-lg">{question.questionText}</p>
                <p className="text-sm text-white/70">Points: {question.points}</p>
              </div>
            ) : (
              <div className="rounded-md bg-black/40 p-4 text-white/80">Waiting for admin…</div>
            )}
          </section>
          <section className="dh-card p-5 md:col-span-2">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-display text-lg uppercase tracking-wider text-white/90">Buzz Order</h2>
              <span className="text-sm text-white/70">Players: {players.length}</span>
            </div>
            {buzzes.length === 0 ? (
              <p className="text-white/60">No buzzes yet.</p>
            ) : (
              <ul className="space-y-2">
                {buzzes.map((b, idx) => (
                  <li
                    key={`${b.playerId}-${b.order}`}
                    className={`flex items-center justify-between rounded-md border px-3 py-2 ${idx === 0 ? 'border-dh-secondary bg-black/60' : 'border-white/10 bg-black/40'}`}
                  >
                    <span className="font-mono text-dh-secondary">#{b.order}</span>
                    <span className="flex-1 px-3">{b.name}</span>
                    <span className="font-mono text-white/80">{msToClock(b.deltaMs)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
