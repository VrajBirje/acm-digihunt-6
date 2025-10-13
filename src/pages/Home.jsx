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
      <main className="mx-auto max-w-4xl px-4 py-16 text-center">
        {/* Hero Section */}
        <div className="mb-12">
          <div className="relative inline-block">
            <h1 className="dh-gradient-header mx-auto mb-4 inline-block rounded-lg px-8 py-6 text-4xl md:text-5xl">
              DigiHunt Racing
            </h1>
            <div className="absolute -inset-2 rounded-lg bg-gradient-to-r from-dh-primary/20 to-dh-secondary/20 blur-xl"></div>
          </div>
          <p className="mx-auto max-w-2xl text-lg text-white/80 leading-relaxed">
            Real-time quiz buzzer with a no-lock queue. <br/>
            <span className="text-dh-secondary font-semibold">Join, buzz, and race to the top!</span>
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-6 mb-12">
          <NeonButton 
            onClick={() => nav('/play')} 
            size="lg"
            className="text-xl px-8 py-4"
          >
            🎮 Join Game
          </NeonButton>
          <NeonButton 
            onClick={() => nav('/admin')} 
            variant="secondary"
            size="lg"
            className="text-xl px-8 py-4"
          >
            ⚙️ Admin Panel
          </NeonButton>
        </div>

        {/* Board Viewer */}
        <div className="mx-auto max-w-md">
          <div className="dh-card p-6">
            <div className="flex items-center justify-center mb-4">
              <span className="text-2xl mr-2">👀</span>
              <h3 className="font-display text-lg text-white/90">View Live Board</h3>
            </div>
            <p className="text-sm text-white/60 mb-4">Watch the quiz in real-time</p>
            <div className="flex gap-3">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="flex-1 rounded-md border border-white/20 bg-black/50 px-4 py-3 font-mono text-lg uppercase outline-none transition-all focus:border-dh-primary focus:bg-black/60"
                placeholder="ROOM CODE"
                maxLength={6}
              />
              <NeonButton 
                onClick={goBoard}
                disabled={!/^[A-Z0-9]{6}$/.test(code)}
              >
                Open Board
              </NeonButton>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
