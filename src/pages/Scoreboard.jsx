import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import ParticleBackground from '../components/ParticleBackground';
import LeaderboardCard from '../components/LeaderboardCard';
import { useSocket } from '../utils/socket';
import LoadingSpinner from '../components/LoadingSpinner';
import NeonButton from '../components/NeonButton';

export default function Scoreboard() {
  const { roomCode: urlRoomCode } = useParams();
  const [roomCode, setRoomCode] = useState(urlRoomCode || '');
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isConnected, setIsConnected] = useState(false);

  const { socket, connected } = useSocket({ role: 'player' });

  // Sort players by score (highest first)
  const sortedPlayers = [...players].sort((a, b) => (b.score || 0) - (a.score || 0));

  useEffect(() => {
    if (!socket) return;

    const handleLobbyUpdate = ({ players }) => {
      setPlayers(players || []);
      setLoading(false);
      setIsConnected(true);
    };

    const handleScoreboardUpdate = ({ players }) => {
      setPlayers(players || []);
    };

    socket.on('lobby:update', handleLobbyUpdate);
    socket.on('scoreboard:update', handleScoreboardUpdate);

    return () => {
      socket.off('lobby:update', handleLobbyUpdate);
      socket.off('scoreboard:update', handleScoreboardUpdate);
    };
  }, [socket]);

  const joinBoard = () => {
    if (!roomCode.trim() || !socket) return;
    
    setLoading(true);
    setError('');
    
    socket.emit('board:join', { roomCode: roomCode.toUpperCase() }, (ack) => {
      if (ack?.ok) {
        const { snapshot } = ack;
        setPlayers(snapshot.players || []);
        setIsConnected(true);
      } else {
        setError('Room not found or connection failed');
        setIsConnected(false);
      }
      setLoading(false);
    });
  };

  // Auto-connect if room code is in URL
  useEffect(() => {
    if (urlRoomCode && socket && connected) {
      joinBoard();
    }
  }, [urlRoomCode, socket, connected]);

  return (
    <div className="min-h-full">
      <Navbar roomCode={isConnected ? roomCode : undefined} />
      <ParticleBackground />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="dh-gradient-header mb-4 rounded-lg px-6 py-4 text-3xl inline-block">
            🏆 Live Scoreboard
          </h1>
          <p className="text-white/70 max-w-2xl mx-auto">
            Track player scores in real-time during the quiz
          </p>
        </div>

        {!isConnected ? (
          <div className="dh-card p-8 max-w-md mx-auto">
            <div className="text-center mb-6">
              <h2 className="text-xl font-display text-white/90 mb-2">Connect to Room</h2>
              <p className="text-sm text-white/60">Enter a room code to view the scoreboard</p>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold text-white/80">Room Code</label>
                <input
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  className="w-full rounded-md border border-white/20 bg-black/50 px-4 py-3 font-mono text-lg uppercase outline-none transition-all focus:border-dh-primary focus:bg-black/60"
                  placeholder="ABC123"
                  maxLength={6}
                  onKeyPress={(e) => e.key === 'Enter' && joinBoard()}
                />
              </div>
              
              {error && (
                <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-3">
                  <p className="text-sm text-red-400 flex items-center">
                    <span className="mr-2">❌</span>
                    {error}
                  </p>
                </div>
              )}
              
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400' : 'bg-red-400'}`}></div>
                  <span className="text-xs text-white/60">
                    {connected ? 'Connected' : 'Disconnected'}
                  </span>
                </div>
                <NeonButton 
                  onClick={joinBoard}
                  disabled={!connected || !roomCode.trim() || loading}
                >
                  {loading ? 'Connecting...' : 'View Scoreboard'}
                </NeonButton>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {loading ? (
              <div className="dh-card p-12">
                <LoadingSpinner text="Loading scoreboard..." />
              </div>
            ) : sortedPlayers.length === 0 ? (
              <div className="dh-card p-8 text-center">
                <div className="text-4xl mb-4">👥</div>
                <h3 className="text-lg font-semibold text-white/90 mb-2">No Players Yet</h3>
                <p className="text-white/60">Waiting for players to join the quiz...</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="text-center">
                  <p className="text-white/70">
                    <span className="font-semibold text-dh-secondary">{sortedPlayers.length}</span> players in room{' '}
                    <span className="font-mono text-dh-primary">{roomCode}</span>
                  </p>
                </div>
                
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {sortedPlayers.map((player, index) => (
                    <LeaderboardCard 
                      key={player.playerId || player.name} 
                      rank={index + 1} 
                      name={player.name} 
                      score={player.score || 0}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
