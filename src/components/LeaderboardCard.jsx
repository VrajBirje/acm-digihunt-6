export default function LeaderboardCard({ rank, name, score }) {
  return (
    <div className="dh-card overflow-hidden">
      <div className="bg-gradient-to-r from-dh-primary to-dh-secondary px-4 py-2">
        <span className="font-display text-black/90">#{rank}</span>
      </div>
      <div className="flex items-center justify-between px-4 py-3">
        <span className="font-semibold">{name}</span>
        <span className="font-mono text-dh-secondary">{score}</span>
      </div>
    </div>
  );
}
