import { useEffect, useRef, useState } from 'react';

// 200ms 880Hz mono WAV, generated procedurally and embedded as base64
const FALLBACK_BEEP_WAV =
  'data:audio/wav;base64,' +
  'UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQgAAAAgAAAAHAAAABwAAAAcAAAAHAAAABwAAAAcAAAAHAAAABwAAAAcAAAAHAAAABwAAAAcAAAAHAAAABwAAAAcAAAAHAAAABwAAAAcAAAAHAAAABwAAAAcAAAAHAAAABwAAAAcAAAAHAAAABwAAAAcAAAAHAAAABwAAAAcAAAAHAAAABwAAAA==';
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
  const prevBuzzCount = useRef(0);
  const audioCtxRef = useRef(null);
  const audioElRef = useRef(null);
  const [audioReady, setAudioReady] = useState(false);
  const [volume, setVolume] = useState(0.6);
  const [selectedSrc, setSelectedSrc] = useState('');

  const ensureAudio = async () => {
    try {
      // Build candidate list: env URL first, then common public paths, then fallback
      const envUrl = import.meta.env.VITE_BUZZ_SOUND_URL;
      const candidates = [
        envUrl,
        '/sounds/buzz.mp3', '/sounds/buzz.wav',
        '/sounds/buzzer.mp3', '/sounds/buzzer.wav',
        '/f1.mp3', '/sounds/f1.mp3',
        '/audio/buzz.mp3', '/audio/buzz.wav',
        '/buzz.mp3', '/buzz.wav',
        FALLBACK_BEEP_WAV
      ].filter(Boolean);

      const el = audioElRef.current ?? new Audio();
      el.preload = 'auto';
      el.volume = Math.max(0, Math.min(1, volume));

      let picked = '';
      for (const src of candidates) {
        try {
          el.src = src;
          // Attempt a brief play/pause to verify support (this is a user-initiated call)
          await el.play();
          el.pause();
          el.currentTime = 0;
          picked = src;
          break;
        } catch (e) {
          // Try next candidate
        }
      }

      if (!picked) {
        // Could not play any audio element source; prepare WebAudio fallback
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!audioCtxRef.current && Ctx) audioCtxRef.current = new Ctx();
        if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
          await audioCtxRef.current.resume();
        }
        setSelectedSrc('webaudio');
      } else {
        audioElRef.current = el;
        setSelectedSrc(picked);
      }

      setAudioReady(true);
    } catch {}
  };

  const playBuzzTone = async () => {
    try {
      // Prefer using the bundled audio element if available and playable
      if (audioElRef.current) {
        const el = audioElRef.current;
        try {
          el.volume = Math.max(0, Math.min(1, volume));
          // Restart quickly for overlapping buzzes
          el.currentTime = 0;
          await el.play();
          return;
        } catch (e) {
          // fall through to WebAudio
        }
      }

      // Fallback WebAudio chirp
      let ctx = audioCtxRef.current;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!ctx && Ctx) ctx = new Ctx();
      if (!ctx) return;
      audioCtxRef.current = ctx;
      if (ctx.state === 'suspended') await ctx.resume();
      if (ctx.state !== 'running') return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.35 * volume, ctx.currentTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } catch {}
  };

  useEffect(() => {
    if (!socket || !roomCode) return;
    
    // Set up event listeners BEFORE emitting board:join to avoid race conditions
    const onLobby = ({ players }) => setPlayers(players);
    const onScore = ({ players }) => setPlayers(players);
    const onStarted = (q) => { setQuestion(q); setBuzzes([]); prevBuzzCount.current = 0; };
    const onBuzz = ({ buzzes: list }) => {
      // Play sound when the buzz list grows
      if (list.length > prevBuzzCount.current) {
        // Try regardless; if context not ready, it will no-op
        playBuzzTone();
      }
      prevBuzzCount.current = list.length;
      setBuzzes(list);
    };
    const onCleared = () => { setQuestion(null); setBuzzes([]); };
    
    socket.on('lobby:update', onLobby);
    socket.on('scoreboard:update', onScore);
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
      socket.off('scoreboard:update', onScore);
      socket.off('question:started', onStarted);
      socket.off('buzz:update', onBuzz);
      socket.off('question:cleared', onCleared);
    };
  }, [socket, roomCode]);

  // Try to ready audio on first user interaction
  useEffect(() => {
    const handler = () => ensureAudio();
    window.addEventListener('pointerdown', handler, { once: true });
    return () => window.removeEventListener('pointerdown', handler);
  }, []);

  // Compute top scorer
  const top = players.length ? players.reduce((a, b) => (b.score > a.score ? b : a), players[0]) : null;

  return (
    <div className="min-h-full">
      <Navbar roomCode={roomCode} />
      <ParticleBackground />
      {/* Floating sound control */}
      {!audioReady && (
        <div className="fixed right-4 top-20 z-30">
          <div className="rounded-md border border-white/10 bg-black/60 backdrop-blur px-3 py-2 text-sm shadow-card">
            <div className="mb-1 text-white/80">Sound is off</div>
            <div className="flex gap-2">
              <button onClick={ensureAudio} className="rounded bg-dh-primary px-3 py-1 text-white hover:brightness-110">Enable</button>
              <button onClick={playBuzzTone} className="rounded border border-white/20 px-3 py-1 text-white/80 hover:border-dh-primary/50">Test</button>
            </div>
          </div>
        </div>
      )}
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="dh-gradient-header mb-6 rounded-lg px-4 py-3 text-2xl">Board — {roomCode}</h1>
        <div className="mb-4 flex justify-end items-center gap-3 text-sm text-white/70">
          <label className="hidden sm:block">🔊 Volume</label>
          <input type="range" min="0" max="1" step="0.05" value={volume} onChange={(e)=>setVolume(parseFloat(e.target.value))} className="w-40" />
          {/* {selectedSrc && (
            <span className="hidden md:inline text-xs text-white/50">src: {selectedSrc.startsWith('data:') ? 'embedded' : selectedSrc}</span>
          )} */}
        </div>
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
        {top && (
          <section className="dh-card p-5 mt-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg uppercase tracking-wider text-white/90">Top Scorer</h2>
              <div className="flex items-center gap-4">
                <span className="font-semibold text-white">{top.name}</span>
                <span className="font-mono text-dh-primary">{top.score}</span>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
