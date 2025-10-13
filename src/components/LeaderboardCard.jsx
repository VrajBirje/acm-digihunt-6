export default function LeaderboardCard({ rank, name, score }) {
  // Medal/trophy icons for top 3
  const getRankIcon = (rank) => {
    switch (rank) {
      case 1: return '🥇';
      case 2: return '🥈';  
      case 3: return '🥉';
      default: return `#${rank}`;
    }
  };

  // Special styling for top 3
  const isTopThree = rank <= 3;
  const rankColors = {
    1: 'from-yellow-400 to-yellow-600',
    2: 'from-gray-300 to-gray-500', 
    3: 'from-amber-600 to-amber-800'
  };

  return (
    <div className={`dh-card overflow-hidden transition-all duration-300 hover:scale-105 ${
      isTopThree ? 'ring-2 ring-dh-primary/30' : ''
    }`}>
      <div className={`px-4 py-2 ${
        isTopThree 
          ? `bg-gradient-to-r ${rankColors[rank]} text-black`
          : 'bg-gradient-to-r from-dh-primary to-dh-secondary text-black'
      }`}>
        <div className="flex items-center justify-between">
          <span className="font-display font-bold text-lg">
            {getRankIcon(rank)}
          </span>
          {isTopThree && (
            <span className="text-xs font-semibold opacity-80 uppercase tracking-wide">
              {rank === 1 ? 'Winner' : rank === 2 ? 'Runner-up' : '3rd Place'}
            </span>
          )}
        </div>
      </div>
      <div className="px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <span className="font-semibold text-white/90 block truncate">{name}</span>
            <span className="text-xs text-white/60">
              {score === 0 ? 'No points yet' : `${score} points`}
            </span>
          </div>
          <div className="ml-4 text-right">
            <span className="font-mono text-2xl font-bold text-dh-secondary">{score}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
