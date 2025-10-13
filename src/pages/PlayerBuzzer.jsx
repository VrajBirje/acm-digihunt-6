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
          <form onSubmit={attemptJoin} className="dh-card space-y-4 p-5">
            <div>
              <label className="mb-1 block text-sm text-white/80">Room Code</label>
              <input
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                className="w-full rounded-md border border-white/10 bg-black/40 px-3 py-2 font-mono uppercase outline-none focus:border-dh-primary"
                placeholder="ABC123"
                maxLength={6}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm text-white/80">Your Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-md border border-white/10 bg-black/40 px-3 py-2 outline-none focus:border-dh-primary"
                placeholder="Player"
                maxLength={20}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-white/60">{connected ? 'Connected' : error ? 'Socket error' : 'Connecting…'}</span>
              <NeonButton type="submit">Join</NeonButton>
            </div>
            {joinError && <p className="text-sm text-red-400">{joinError}</p>}
          </form>
        ) : (
          <div className="space-y-6">
            <div className="dh-card p-6 text-center">
              <p className="mb-4 text-white/80">Room {roomCode}</p>
              <NeonButton
                onClick={sendBuzz}
                disabled={!canBuzz}
                className={`mx-auto block h-28 w-28 rounded-full text-xl ${canBuzz ? '' : 'opacity-60'} `}
              >
                BUZZ
              </NeonButton>
              <p className="mt-3 text-sm text-white/70">One buzz per round. No lock queue.</p>
            </div>
            {buzzInfo && (
              <div className="dh-card p-4 text-center">
                {buzzInfo.rejected ? (
                  <p className="text-white/80">Buzz rejected: {buzzInfo.reason}</p>
                ) : (
                  <p className="text-white/90">
                    You buzzed <span className="text-dh-secondary">#{buzzInfo.order}</span> at{' '}
                    <span className="font-mono text-dh-primary">{msToClock(buzzInfo.deltaMs)}</span>
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
