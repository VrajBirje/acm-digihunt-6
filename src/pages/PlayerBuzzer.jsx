import { useEffect, useMemo, useState } from 'react';
import { useSocket } from '../utils/socket';
import { msToClock } from '../utils/time';
import ParticleBackground from '../components/ParticleBackground';
import Navbar from '../components/Navbar';
import NeonButton from '../components/NeonButton';

const NAME_RULE = /^[A-Za-z0-9 ]{2,20}$/;

export default function PlayerBuzzer() {
  const [roomCode, setRoomCode] = useState(localStorage.getItem('dh_room') || '');
  const [name, setName] = useState(localStorage.getItem('dh_name') || '');
  const [playerId, setPlayerId] = useState(() => localStorage.getItem('dh_pid') || crypto.randomUUID());
  const { socket, connected, error } = useSocket();

  const [joined, setJoined] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [roundId, setRoundId] = useState(null);
  const [canBuzz, setCanBuzz] = useState(false);
  const [buzzInfo, setBuzzInfo] = useState(null);

  useEffect(() => {
    localStorage.setItem('dh_pid', playerId);
  }, [playerId]);

  useEffect(() => {
    if (!socket) return;
    const onStarted = ({ roundId: r, questionId, questionText }) => {
      setRoundId(r);
      setBuzzInfo(null);
      setCanBuzz(true);
    };
    const onCleared = () => {
      setRoundId(null);
      setBuzzInfo(null);
      setCanBuzz(false);
    };
    const onEnded = () => {
      setJoined(false);
      setCanBuzz(false);
      setRoundId(null);
    };
    socket.on('question:started', onStarted);
    socket.on('question:cleared', onCleared);
    socket.on('session:ended', onEnded);
    return () => {
      socket?.off('question:started', onStarted);
      socket?.off('question:cleared', onCleared);
      socket?.off('session:ended', onEnded);
    };
  }, [socket]);

  // Rejoin on reconnect so server has playerId bound again
  useEffect(() => {
    if (!socket) return;
    const onConnect = () => {
      if (joined && roomCode && name) {
        socket.emit(
          'player:join',
          { roomCode: roomCode.toUpperCase(), name, playerId },
          (ack) => {
            if (!ack?.ok) {
              setJoined(false);
              const errorMessages = {
                ROOM_NOT_FOUND: 'Room not found',
                SESSION_ENDED: 'Quiz session has ended',
                SESSION_FULL: 'Quiz is full'
              };
              const errorMsg = errorMessages[ack?.error] || ack?.error || 'Unknown error';
              setJoinError('Reconnection failed: ' + errorMsg);
            }
          }
        );
      }
    };
    socket.on('connect', onConnect);
    return () => socket.off('connect', onConnect);
  }, [socket, joined, roomCode, name, playerId]);
  const attemptJoin = async (e) => {
    e?.preventDefault();
    setJoinError('');
    const code = roomCode.trim().toUpperCase();
    const nm = name.trim();
    if (!/^[A-Z0-9]{6}$/.test(code)) return setJoinError('Enter a 6-letter room code');
    if (!NAME_RULE.test(nm)) return setJoinError('Name: 2–20 letters/numbers/spaces');
    if (!socket) return setJoinError('Socket not ready');
    socket.emit('player:join', { roomCode: code, name: nm, playerId }, (ack) => {
      if (ack?.ok) {
        // Only persist to localStorage after successful join
        localStorage.setItem('dh_room', code);
        localStorage.setItem('dh_name', nm);
        setJoined(true);
      } else {
        const errorMessages = {
          ROOM_NOT_FOUND: 'Room not found. Check the room code.',
          SESSION_ENDED: 'This quiz session has ended.',
          INVALID_NAME: 'Please enter a valid name (2-20 characters).',
          NAME_TAKEN: 'This name is already taken. Please choose another.',
          SESSION_FULL: 'Sorry, this quiz is full. Maximum players reached.'
        };
        const errorMsg = errorMessages[ack?.error] || ack?.error || 'Join failed';
        setJoinError(errorMsg);
      }
    });
  };

  const sendBuzz = () => {
    if (!socket || !roundId || !roomCode) return;
    setCanBuzz(false);
    
    // Set up timeout recovery in case server acknowledgment is lost
    const timeoutId = setTimeout(() => {
      setCanBuzz(true);
      setBuzzInfo({ rejected: true, reason: 'TIMEOUT - Server did not respond' });
    }, 5000); // 5 second timeout
    
    socket.emit('player:buzz', { roomCode: roomCode.toUpperCase(), roundId }, (ack) => {
      // Clear timeout since we received a response
      clearTimeout(timeoutId);
      
      if (ack?.accepted) {
        setBuzzInfo({ order: ack.order, deltaMs: ack.deltaMs });
        // Keep canBuzz as false since buzz was accepted
      } else {
        setBuzzInfo({ rejected: true, reason: ack?.reason || 'REJECTED' });
        // Re-enable buzzing for rejected attempts
        setCanBuzz(true);
      }
    });
    
    try {
      if (navigator.vibrate) navigator.vibrate(50);
    } catch {}
  };

  return (
    <div className="min-h-full">
      <Navbar />
      <ParticleBackground />
      <main className="mx-auto max-w-xl px-4 py-8">
        <h1 className="dh-gradient-header mb-6 rounded-lg px-4 py-3 text-2xl">Player Buzzer</h1>

        {!joined ? (
          <form onSubmit={attemptJoin} className="dh-card space-y-4 p-6">
            <div className="text-center mb-4">
              <h2 className="text-lg font-display text-white/90">Join the Quiz</h2>
              <p className="text-sm text-white/60 mt-1">Enter your room code and name to participate</p>
            </div>
            
            <div>
              <label className="mb-2 block text-sm font-semibold text-white/80">Room Code</label>
              <input
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                className="w-full rounded-md border border-white/20 bg-black/50 px-4 py-3 font-mono text-lg uppercase outline-none transition-all focus:border-dh-primary focus:bg-black/60 focus:ring-2 focus:ring-dh-primary/20"
                placeholder="ABC123"
                maxLength={6}
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-white/80">Your Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-md border border-white/20 bg-black/50 px-4 py-3 outline-none transition-all focus:border-dh-primary focus:bg-black/60 focus:ring-2 focus:ring-dh-primary/20"
                placeholder="Enter your name"
                maxLength={20}
              />
            </div>
            
            {joinError && (
              <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-3">
                <p className="text-sm text-red-400 flex items-center">
                  <span className="mr-2">❌</span>
                  {joinError}
                </p>
              </div>
            )}
            
            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400' : error ? 'bg-red-400' : 'bg-yellow-400'}`}></div>
                <span className="text-xs text-white/60">
                  {connected ? 'Connected' : error ? 'Connection error' : 'Connecting…'}
                </span>
              </div>
              <NeonButton 
                type="submit" 
                disabled={!connected || !roomCode.trim() || !name.trim()}
                size="lg"
              >
                Join Game
              </NeonButton>
            </div>
          </form>
        ) : (
          <div className="space-y-6">
            {/* Room Status */}
            <div className="dh-card p-4 text-center">
              <div className="flex items-center justify-center space-x-2 mb-2">
                <span className="text-2xl">🎮</span>
                <h2 className="font-display text-xl text-white/90">Room {roomCode}</h2>
              </div>
              <p className="text-sm text-white/60">Ready to buzz when question appears</p>
            </div>

            {/* Main Buzzer */}
            <div className="dh-card p-8 text-center">
              <div className="relative">
                <NeonButton
                  onClick={sendBuzz}
                  disabled={!canBuzz}
                  className={`mx-auto block h-32 w-32 rounded-full text-2xl font-bold transition-all duration-300 relative z-10 ${
                    canBuzz 
                      ? 'bg-gradient-to-br from-dh-primary to-dh-secondary hover:scale-105 active:scale-95 animate-pulse' 
                      : 'bg-gray-600/50 cursor-not-allowed opacity-50'
                  }`}
                >
                  {canBuzz ? '🔥 BUZZ' : '⏳'}
                </NeonButton>
                {canBuzz && (
                  <div className="pointer-events-none absolute -inset-4 -z-10 rounded-full bg-gradient-to-r from-dh-primary/20 to-dh-secondary/20 blur-xl"></div>
                )}
              </div>
              <div className="mt-6 space-y-2">
                <p className="text-sm text-white/70">
                  {canBuzz ? 'Tap to buzz in!' : 'Wait for the next question'}
                </p>
                <p className="text-xs text-white/50">One buzz per round • No lock queue</p>
              </div>
            </div>

            {/* Buzz Result */}
            {buzzInfo && (
              <div className="dh-card p-6 text-center">
                {buzzInfo.rejected ? (
                  <div className="space-y-2">
                    <div className="text-3xl">❌</div>
                    <h3 className="text-lg font-semibold text-red-400">Buzz Rejected</h3>
                    <p className="text-white/70">{buzzInfo.reason}</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="text-3xl">🎯</div>
                    <h3 className="text-lg font-semibold text-green-400">Buzz Registered!</h3>
                    <div className="flex items-center justify-center space-x-4 mt-4">
                      <div className="text-center">
                        <p className="text-xs text-white/60 uppercase tracking-wide">Position</p>
                        <p className="text-2xl font-bold text-dh-secondary">#{buzzInfo.order}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-white/60 uppercase tracking-wide">Time</p>
                        <p className="text-xl font-mono text-dh-primary">{msToClock(buzzInfo.deltaMs)}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
