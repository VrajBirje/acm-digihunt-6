import Navbar from '../components/Navbar';
import ParticleBackground from '../components/ParticleBackground';
import LeaderboardCard from '../components/LeaderboardCard';

export default function Scoreboard() {
  const demo = [
    { name: 'Player A', score: 120 },
    { name: 'Player B', score: 90 },
    { name: 'Player C', score: 60 },
  ];
  return (
    <div className="min-h-full">
      <Navbar />
      <ParticleBackground />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="dh-gradient-header mb-6 rounded-lg px-4 py-3 text-2xl">Scoreboard</h1>
        <div className="grid gap-4 sm:grid-cols-2">
          {demo.map((p, i) => (
            <LeaderboardCard key={p.name} rank={i + 1} name={p.name} score={p.score} />
          ))}
        </div>
      </main>
    </div>
  );
}
