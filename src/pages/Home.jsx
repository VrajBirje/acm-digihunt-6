import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ParticleBackground from '../components/ParticleBackground';
import Navbar from '../components/Navbar';
import NeonButton from '../components/NeonButton';

export default function Home() {
  const [code, setCode] = useState('');
  const nav = useNavigate();
  const goBoard = () => {
    const c = code.trim().toUpperCase();
    if (/^[A-Z0-9]{6}$/.test(c)) nav(`/board/${c}`);
  };
  return (
    <div className="min-h-full">
      <Navbar />
      <ParticleBackground />
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="dh-gradient-header mx-auto mb-6 inline-block rounded-lg px-6 py-4 text-3xl">DigiHunt Racing Dashboard</h1>
        <p className="mx-auto max-w-2xl text-white/80">Real-time quiz buzzer with a no-lock queue. Join, buzz, and race to the top.</p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <NeonButton onClick={() => nav('/play')}>Join Game</NeonButton>
          <NeonButton onClick={() => nav('/admin')}>Admin</NeonButton>
        </div>

        <div className="mx-auto mt-8 max-w-md rounded-xl border border-white/10 bg-black/40 p-4 shadow-card">
          <label className="mb-2 block text-sm text-white/70">View Board</label>
          <div className="flex gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="flex-1 rounded-md border border-white/10 bg-black/40 px-3 py-2 font-mono uppercase outline-none focus:border-dh-primary"
              placeholder="ROOM"
              maxLength={6}
            />
            <NeonButton onClick={goBoard}>Open</NeonButton>
          </div>
        </div>
      </main>
    </div>
  );
}
