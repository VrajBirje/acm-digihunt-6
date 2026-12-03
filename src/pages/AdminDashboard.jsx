import { useEffect, useMemo, useState } from 'react';
import { useSocket } from '../utils/socket';
import { auth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from '../utils/firebase';
import Navbar from '../components/Navbar';
import ParticleBackground from '../components/ParticleBackground';
import NeonButton from '../components/NeonButton';

export default function AdminDashboard() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loading, setLoading] = useState(true);
  const [idToken, setIdToken] = useState(null);
  const [quizId, setQuizId] = useState(localStorage.getItem('dh_current_quiz') || '');
  
  // Only create socket connection when user is authenticated
  const { socket, connected, error } = useSocket({ 
    role: 'admin', 
    token: idToken
  });
  const [roomCode, setRoomCode] = useState('');
  const [players, setPlayers] = useState([]);
  const [buzzes, setBuzzes] = useState([]);
  const [question, setQuestion] = useState(null);
  const [roundId, setRoundId] = useState(null);
  const [uploadState, setUploadState] = useState({ busy: false, msg: '' });
  const [sessionStatus, setSessionStatus] = useState('idle'); // idle, creating, active, error
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [availableQuestions, setAvailableQuestions] = useState([]);
  const [showQuestionSelector, setShowQuestionSelector] = useState(false);
  const [selectedQuestionId, setSelectedQuestionId] = useState(null);
  const [existingQuizzes, setExistingQuizzes] = useState([]);
  const [showQuizSelector, setShowQuizSelector] = useState(false);
  const [loadingQuizzes, setLoadingQuizzes] = useState(false);
  const [awardTarget, setAwardTarget] = useState(null); // playerId to award for selected answer
  const [incorrectPoints, setIncorrectPoints] = useState(-5); // points given for incorrect answers
  const [awardedPlayerIds, setAwardedPlayerIds] = useState(new Set()); // track awarded players per round

  useEffect(() => {
    if (!socket) return;
    socket.on('lobby:update', ({ players }) => setPlayers(players));
    socket.on('buzz:update', ({ buzzes }) => setBuzzes(buzzes));
    socket.on('question:started', (q) => { 
      setQuestion(q); 
      setRoundId(q.roundId); 
      setBuzzes([]); 
      setAwardedPlayerIds(new Set());
    });
  socket.on('question:cleared', () => { setQuestion(null); setRoundId(null); setBuzzes([]); setAwardedPlayerIds(new Set()); });
    socket.on('scoreboard:update', ({ players }) => setPlayers(players));
    return () => {
      socket?.off('lobby:update');
      socket?.off('buzz:update');
      socket?.off('question:started');
      socket?.off('question:cleared');
      socket?.off('scoreboard:update');
    };
  }, [socket]);

  // Firebase Auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      setLoading(false);
      if (user) {
        setLoginError('');
        try {
          // Get Firebase ID token for socket authentication
          const token = await user.getIdToken();
          setIdToken(token);
        } catch (error) {
          console.error('Failed to get ID token:', error);
        }
      } else {
        setIdToken(null);
      }
    });
    return unsubscribe;
  }, []);

  // Firebase login function
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setLoginError('');
    
    try {
      await signInWithEmailAndPassword(auth, email, password);
      // User state will be updated by onAuthStateChanged
    } catch (error) {
      setLoginError(error.message);
      setLoading(false);
    }
  };

  // Firebase logout function
  const handleLogout = async () => {
    try {
      await signOut(auth);
      // User state will be updated by onAuthStateChanged
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;
    
    const handleQuestionStarted = (data) => {
      setQuestion({
        questionId: data.questionId,
        questionText: data.questionText,
        points: data.points,
        roundId: data.roundId
      });
      setRoundId(data.roundId);
      setBuzzes([]);
    };
    
    const handlePlayerJoined = (data) => {
      if (roomCode) {
        socket.emit('board:join', { roomCode }, (ack) => {
          if (ack?.ok) {
            setPlayers(ack.snapshot.players || []);
          }
        });
      }
    };
    
    const handleBuzzUpdate = (data) => {
      setBuzzes(data.buzzes || []);
    };
    
    const handleRoundEnd = (data) => {
      setQuestion(null);
      setBuzzes([]);
      setRoundId(null);
    };

    const handleSessionEnded = (data) => {
      setRoomCode('');
      setPlayers([]);
      setBuzzes([]);
      setQuestion(null);
      setRoundId(null);
      setSessionStatus('idle');
      localStorage.removeItem('dh_current_room');
    };
    
    // Listen to actual server events
    socket.on('question:started', handleQuestionStarted);
    socket.on('player:joined', handlePlayerJoined);
    socket.on('buzz:update', handleBuzzUpdate);
    socket.on('round:ended', handleRoundEnd);
    socket.on('session:ended', handleSessionEnded);
    
    return () => {
      socket.off('question:started', handleQuestionStarted);
      socket.off('player:joined', handlePlayerJoined);
      socket.off('buzz:update', handleBuzzUpdate);
      socket.off('round:ended', handleRoundEnd);
      socket.off('session:ended', handleSessionEnded);
    };
  }, [socket, roomCode]);

  const createSession = () => {
    let sessionQuizId = quizId;
    if (!sessionQuizId) {
      sessionQuizId = prompt('Quiz ID?');
      if (!sessionQuizId) return;
      setQuizId(sessionQuizId);
      localStorage.setItem('dh_current_quiz', sessionQuizId);
    }
    if (!socket) return;
    
    setSessionStatus('creating');
    socket.emit('admin:createSession', { quizId: sessionQuizId }, (ack) => {
      if (ack?.ok) {
        setRoomCode(ack.roomCode);
        setSessionStatus('active');
        // Join as board to receive updates
        joinBoard(ack.roomCode);
      } else {
        alert(ack?.error || 'Failed to create session');
        setSessionStatus('error');
      }
    });
  };

  const joinBoard = (roomCode) => {
    if (!socket || !roomCode) return;
    socket.emit('board:join', { roomCode }, (ack) => {
      if (ack?.ok) {
        const { snapshot } = ack;
        setPlayers(snapshot.players || []);
        setBuzzes(snapshot.buzzes || []);
        // default award target to the first in queue if exists
        setAwardTarget((snapshot.buzzes || [])[0]?.playerId || null);
        if (snapshot.question) {
          setQuestion(snapshot.question);
          setRoundId(snapshot.roundId);
        }
      }
    });
  };

  // Auto-join board when socket and roomCode are available
  useEffect(() => {
    if (socket && roomCode && user) {

      joinBoard(roomCode);
    }
  }, [socket, roomCode, user]);

  // Update default award target when buzz queue changes
  useEffect(() => {
    if (!awardTarget && buzzes.length > 0) {
      setAwardTarget(buzzes[0].playerId);
    }
  }, [buzzes, awardTarget]);

  // Save room code to localStorage
  useEffect(() => {
    if (roomCode) {
      localStorage.setItem('dh_current_room', roomCode);
    } else {
      // Check for saved room code on mount
      const savedRoom = localStorage.getItem('dh_current_room');
      if (savedRoom && socket && user) {
        setRoomCode(savedRoom);
      }
    }
  }, [roomCode, socket, user]);

  // Auto-load questions when quiz ID is available (but don't show selector)
  useEffect(() => {
    if (quizId && user) {
      const loadQuestions = async () => {
        try {
          const api = import.meta.env.VITE_API_BASE;
          const res = await fetch(`${api}/api/quizzes/${quizId}/questions`);
          
          if (res.ok) {
            const data = await res.json();
            setAvailableQuestions(data.questions || []);
          }
        } catch (error) {
          // Handle error silently for auto-loading
        }
      };
      loadQuestions();
    }
  }, [quizId, user]);

  const fetchExistingQuizzes = async () => {
    setLoadingQuizzes(true);
    try {
      const api = import.meta.env.VITE_API_BASE;
      const res = await fetch(`${api}/api/quizzes`);
      if (res.ok) {
        const data = await res.json();
        setExistingQuizzes(data.quizzes || []);
        setShowQuizSelector(true);
      } else {
        alert('Failed to fetch existing quizzes.');
      }
    } catch (error) {
      alert('Error connecting to server. Please check your connection.');
    } finally {
      setLoadingQuizzes(false);
    }
  };

  const selectQuiz = (selectedQuizId) => {
    setQuizId(selectedQuizId);
    localStorage.setItem('dh_current_quiz', selectedQuizId);
    setShowQuizSelector(false);
    
    // Auto-load questions for the selected quiz
    setTimeout(async () => {
      try {
        const api = import.meta.env.VITE_API_BASE;
        const res = await fetch(`${api}/api/quizzes/${selectedQuizId}/questions`);
        if (res.ok) {
          const data = await res.json();
          setAvailableQuestions(data.questions || []);
        }
      } catch (error) {
        // Handle error silently
      }
    }, 500);
  };

  const fetchAvailableQuestions = async () => {
    if (!quizId) {
      alert('Please set a Quiz ID first');
      return;
    }
    
    try {
      const api = import.meta.env.VITE_API_BASE;
      const res = await fetch(`${api}/api/quizzes/${quizId}/questions`);
      if (res.ok) {
        const data = await res.json();
        setAvailableQuestions(data.questions || []);
        
        if ((data.questions || []).length === 0) {
          alert('No questions found for this Quiz ID. Please import questions first.');
          return;
        }
        
        setShowQuestionSelector(true);
      } else {
        alert('Failed to fetch questions. Make sure the server is running.');
      }
    } catch (error) {
      alert('Error connecting to server. Please check your connection.');
    }
  };

  const startRandom = () => {
    if (!roomCode) return alert('No room');
    socket.emit('admin:startQuestion', { roomCode, random: true }, (ack) => {
      if (!ack?.ok) alert(ack?.error || 'Start failed');
    });
  };

  const startSpecificQuestion = (questionId) => {
    if (!roomCode) return alert('No room');
    setShowQuestionSelector(false);
    socket.emit('admin:startQuestion', { roomCode, questionId }, (ack) => {
      if (!ack?.ok) alert(ack?.error || 'Start failed');
    });
  };

  const markAnswer = (playerId) => {
    if (!roomCode || !roundId) return alert('No active round');
    if (awardedPlayerIds.has(playerId)) return;
    socket.emit('admin:markAnswer', { roomCode, playerId, correct: true }, (ack) => {
      if (!ack?.ok) alert(ack?.error || 'Mark failed');
      else setAwardedPlayerIds(prev => new Set(prev).add(playerId));
    });
  };

  const markIncorrect = (playerId) => {
    if (!roomCode || !roundId) return alert('No active round');
    if (awardedPlayerIds.has(playerId)) return;
    socket.emit('admin:markAnswer', { roomCode, playerId, correct: false, points: Number(incorrectPoints) || 0 }, (ack) => {
      if (!ack?.ok) alert(ack?.error || 'Mark failed');
      else setAwardedPlayerIds(prev => new Set(prev).add(playerId));
    });
  };

  const nextQuestion = () => {
    if (!roomCode) return;
    socket.emit('admin:nextQuestion', { roomCode }, (ack) => {
      if (!ack?.ok) alert('Next failed');
    });
  };

  const confirmEndSession = () => {
    setShowEndConfirm(true);
  };

  const clearQuestion = () => {
    if (!roomCode) return;
    
    // Clear question state locally
    setQuestion(null);
    setRoundId(null);
    setBuzzes([]);
    
    // Emit clear to server (you'll need to add this handler on server)
    socket.emit('admin:clearQuestion', { roomCode });
  };

  const endSession = () => {
    if (!roomCode) return;
    
    setShowEndConfirm(false);
    
    socket.emit('admin:endSession', { roomCode }, (ack) => {
      if (ack?.ok) {
        // Clear all session state
        setRoomCode('');
        setPlayers([]);
        setBuzzes([]);
        setQuestion(null);
        setRoundId(null);
        setSessionStatus('idle');
        
        // Clear from localStorage
        localStorage.removeItem('dh_current_room');
        

      } else {
        alert(ack?.error || 'Failed to end session');
      }
    });
  };

  const onUpload = async (e) => {
    e.preventDefault();
    let importQuizId = quizId;
    if (!importQuizId) {
      importQuizId = prompt('Quiz ID for import?');
      if (!importQuizId) return;
      setQuizId(importQuizId);
      localStorage.setItem('dh_current_quiz', importQuizId);
    }
    const file = e.target.elements.file.files[0];
    if (!file) return alert('Choose a CSV/XLSX file');
    const api = import.meta.env.VITE_API_BASE;
    if (!api) return alert('VITE_API_BASE not set');
    setUploadState({ busy: true, msg: '' });
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch(`${api}/api/quizzes/${importQuizId}/import`, { method: 'POST', body: fd });
      const data = await res.json();
      if (data.ok) {
        setUploadState({ busy: false, msg: `Imported ${data.created}, skipped ${data.skipped}` });
        // Refresh questions after successful import
        if (data.created > 0) {
          setTimeout(async () => {
            try {
              const api = import.meta.env.VITE_API_BASE;
              const res = await fetch(`${api}/api/quizzes/${importQuizId}/questions`);
              if (res.ok) {
                const questionData = await res.json();
                setAvailableQuestions(questionData.questions || []);
              }
            } catch (error) {
              // Handle refresh error silently
            }
          }, 1000);
        }
      } else {
        setUploadState({ busy: false, msg: data.error || 'Import failed' });
      }
    } catch (err) {
      setUploadState({ busy: false, msg: err.message });
    }
  };

  // Show loading screen while checking auth
  if (loading) {
    return (
      <div className="min-h-full">
        <Navbar roomCode={roomCode} />
        <ParticleBackground />
        <main className="mx-auto max-w-6xl px-4 py-8">
          <div className="dh-card p-8 text-center">
            <h1 className="dh-gradient-header mb-4 text-2xl">Loading...</h1>
            <p className="text-white/70">Checking authentication...</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-full">
      <Navbar roomCode={roomCode} />
      <ParticleBackground />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="dh-gradient-header mb-6 rounded-lg px-4 py-3 text-2xl">Admin Dashboard</h1>

        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="dh-card p-4">
            <h3 className="mb-3 font-display text-sm uppercase tracking-wider text-white/90">Authentication</h3>
            <p className="mb-3 text-sm text-white/70">Socket: {connected ? 'Connected' : error ? 'Error' : 'Connecting…'}</p>
            
            {user ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-white/70">Logged in as:</p>
                    <p className="font-mono text-sm text-dh-primary">{user.email}</p>
                  </div>
                  <NeonButton onClick={handleLogout} size="sm">Logout</NeonButton>
                </div>
              </div>
            ) : (
              <form onSubmit={handleLogin} className="space-y-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Admin Email"
                  className="w-full rounded-md border border-white/10 bg-black/40 px-3 py-2 text-sm"
                  required
                />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full rounded-md border border-white/10 bg-black/40 px-3 py-2 text-sm"
                  required
                />
                {loginError && (
                  <p className="text-xs text-red-400">{loginError}</p>
                )}
                <NeonButton type="submit" disabled={loading}>
                  {loading ? 'Signing In...' : 'Sign In'}
                </NeonButton>
              </form>
            )}
          </div>

          <div className="dh-card p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/70">Current Quiz ID</p>
                <p className="font-mono text-lg text-dh-primary">{quizId || '—'}</p>
                <p className="text-sm text-white/70 mt-2">Room Code</p>
                <p className="font-mono text-xl">{roomCode || '—'}</p>
              </div>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <NeonButton 
                    onClick={fetchExistingQuizzes}
                    disabled={loadingQuizzes}
                    size="sm"
                    variant="secondary"
                  >
                    {loadingQuizzes ? 'Loading...' : '📋 Browse Quizzes'}
                  </NeonButton>
                  <NeonButton 
                    onClick={() => {
                      const newQuizId = prompt('Enter Quiz ID:', quizId);
                      if (newQuizId) {
                        setQuizId(newQuizId);
                        localStorage.setItem('dh_current_quiz', newQuizId);
                      }
                    }}
                    size="sm"
                  >
                    ✏️ Manual Entry
                  </NeonButton>
                </div>
                <NeonButton onClick={createSession} className="w-full">
                  🎮 Create Session
                </NeonButton>
              </div>
            </div>
          </div>
        </div>

        {/* Only show dashboard functionality when authenticated */}
        {user && (
        <>
          {/* Session Status Bar */}
          <div className="dh-card p-4 mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-6">
                <div>
                  <p className="text-xs text-white/50 uppercase tracking-wider">Status</p>
                  <p className="font-display text-lg">
                    {!roomCode ? (
                      <span className="text-yellow-400">⚡ Ready to Create Session</span>
                    ) : question ? (
                      <span className="text-green-400">🎮 Round Active</span>
                    ) : (
                      <span className="text-blue-400">📋 Session Created</span>
                    )}
                  </p>
                </div>
                {roomCode && (
                  <div>
                    <p className="text-xs text-white/50 uppercase tracking-wider">Room Code</p>
                    <p className="font-mono text-2xl text-dh-primary">{roomCode}</p>
                  </div>
                )}
                {question && (
                  <div>
                    <p className="text-xs text-white/50 uppercase tracking-wider">Current Round</p>
                    <p className="font-mono text-lg text-dh-secondary">{question.roundId || 'N/A'}</p>
                  </div>
                )}
              </div>
              <div className="text-right">
                <p className="text-xs text-white/50 uppercase tracking-wider">Players Online</p>
                <p className="font-display text-3xl text-white">{players.length}</p>
                {roomCode && (
                  <div className="mt-3">
                    <NeonButton 
                      onClick={confirmEndSession} 
                      variant="danger" 
                      size="sm"
                    >
                      🛑 End Session
                    </NeonButton>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Question Control Panel */}
            <div className="dh-card p-6 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-xl uppercase tracking-wider">Question Control</h2>
                <div className="flex gap-2 items-center">
                  <div className="hidden sm:flex items-center gap-2 mr-3">
                    <label className="text-xs text-white/60">Incorrect pts</label>
                    <input
                      type="number"
                      value={incorrectPoints}
                      onChange={(e) => setIncorrectPoints(e.target.value)}
                      className="w-20 rounded border border-white/10 bg-black/40 px-2 py-1 text-sm"
                    />
                  </div>
                  {!question ? (
                    <>
                      <NeonButton onClick={startRandom} disabled={!roomCode} variant="primary">
                        🎲 Random Question
                      </NeonButton>
                      <NeonButton onClick={fetchAvailableQuestions} disabled={!roomCode || !quizId} variant="secondary">
                        📋 Select Question
                      </NeonButton>
                    </>
                  ) : (
                    <>
                      <NeonButton onClick={startRandom} variant="secondary">
                        ⏭️ Next Question
                      </NeonButton>
                      <NeonButton onClick={clearQuestion} variant="danger">
                        🛑 Clear Question
                      </NeonButton>
                    </>
                  )}
                </div>
              </div>

              {/* Current Question Display */}
              {question ? (
                <div className="space-y-4">
                  {/* Question Card */}
                  <div className="rounded-lg border-2 border-dh-primary bg-gradient-to-r from-dh-primary/20 to-dh-secondary/20 p-4">
                    <div className="mb-2 flex items-center justify-between">
                      <div className="flex gap-2">
                        <span className="rounded-full bg-dh-primary/20 px-3 py-1 text-xs font-mono uppercase tracking-wider text-dh-primary">
                          Q{question.questionId || '?'}
                        </span>
                        {question.originalRoundId && (
                          <span className="rounded-full bg-blue-500/20 px-3 py-1 text-xs font-mono uppercase tracking-wider text-blue-400">
                            {question.originalRoundId}
                          </span>
                        )}
                      </div>
                      <span className="rounded-full bg-dh-secondary/20 px-3 py-1 text-sm font-bold text-dh-secondary">
                        {question.points} pts
                      </span>
                    </div>
                    <p className="text-lg font-semibold text-white">{question.questionText}</p>

                    {Array.isArray(question.answers) && question.answers.length > 0 && (
                      <div className="mt-4">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="text-sm text-white/70 uppercase tracking-wide">Answers</h4>
                          {buzzes.length > 0 && (
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-white/60">Award to:</span>
                              <select
                                className="bg-black/40 border border-white/10 rounded px-2 py-1 text-sm"
                                value={awardTarget || ''}
                                onChange={(e) => setAwardTarget(e.target.value || null)}
                              >
                                {buzzes.map(b => (
                                  <option key={b.playerId} value={b.playerId}>{`#${b.order} ${b.name}`}</option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {question.answers.map((a, idx) => (
                            <div key={idx} className="flex items-center justify-between rounded-md bg-black/30 border border-white/10 px-3 py-2">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs text-white/50">{idx + 1}.</span>
                                <span className="text-white">{a.text}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="rounded-full bg-dh-secondary/20 px-2 py-0.5 text-xs font-bold text-dh-secondary">{a.points} pts</span>
                                <NeonButton 
                                  size="xs"
                                  onClick={() => {
                                    const targetId = awardTarget || buzzes[0]?.playerId;
                                    if (!targetId) return alert('No player has buzzed yet');
                                    if (awardedPlayerIds.has(targetId)) return;
                                    socket.emit('admin:markAnswer', { roomCode, playerId: targetId, correct: true, points: a.points }, (ack) => {
                                      if (!ack?.ok) alert(ack?.error || 'Failed to award points');
                                      else setAwardedPlayerIds(prev => new Set(prev).add(targetId));
                                    });
                                  }}
                                  disabled={!buzzes.length || (awardTarget ? awardedPlayerIds.has(awardTarget) : awardedPlayerIds.has(buzzes[0]?.playerId))}
                                >
                                  Award
                                </NeonButton>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {/* Debug panel - remove after testing
                    {process.env.NODE_ENV === 'development' && (
                      <details className="mt-4">
                        <summary className="text-xs text-gray-400 cursor-pointer">Debug Info</summary>
                        <pre className="mt-2 text-xs text-gray-400 bg-black/20 p-2 rounded">
                          {JSON.stringify(question, null, 2)}
                        </pre>
                      </details>
                    )} */}
                  </div>

                  {/* Buzzer Queue */}
                  <div>
                    <h3 className="mb-3 font-display text-sm uppercase tracking-wider text-white/80">
                      Buzzer Queue ({buzzes.length})
                    </h3>
                    {buzzes.length > 0 ? (
                      <div className="space-y-2">
                        {buzzes.map((b, index) => (
                          <div 
                            key={b.playerId}
                            className={`flex items-center justify-between rounded-lg border p-3 ${
                              index === 0 
                                ? 'border-dh-primary bg-dh-primary/10' 
                                : 'border-white/10 bg-black/40'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <span className={`flex h-8 w-8 items-center justify-center rounded-full font-mono text-sm font-bold ${
                                index === 0 
                                  ? 'bg-dh-primary text-black' 
                                  : 'bg-white/10 text-white/60'
                              }`}>
                                #{b.order}
                              </span>
                              <span className="font-medium">{b.name}</span>
                              {index === 0 && (
                                <span className="rounded-full bg-green-500/20 px-2 py-1 text-xs text-green-400">
                                  FIRST
                                </span>
                              )}
                            </div>
                            <div className="flex gap-2">
                              <NeonButton 
                                onClick={() => markAnswer(b.playerId)} 
                                size="sm"
                                variant={index === 0 ? 'primary' : 'secondary'}
                                disabled={awardedPlayerIds.has(b.playerId)}
                              >
                                ✅ Correct
                              </NeonButton>
                              <NeonButton 
                                onClick={() => markIncorrect(b.playerId)} 
                                size="sm"
                                variant="danger"
                                disabled={awardedPlayerIds.has(b.playerId)}
                              >
                                ❌ Incorrect
                              </NeonButton>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-lg border border-dashed border-white/20 p-6 text-center">
                        <p className="text-white/60">⏳ Waiting for players to buzz in...</p>
                        <p className="text-sm text-white/40">Players can press their buzzer button to answer</p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-white/20 p-8 text-center">
                  <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-white/5 flex items-center justify-center">
                    <span className="text-2xl">❓</span>
                  </div>
                  <h3 className="mb-2 text-lg font-semibold">No Active Question</h3>
                  <div className="text-white/60 mb-4">
                    {!roomCode ? (
                      <div>
                        <p className="mb-2">Ready to start your quiz! Follow these steps:</p>
                        <ol className="text-sm space-y-1 text-left max-w-md mx-auto">
                          <li>1. Set your Quiz ID {quizId && <span className="text-green-400">✓</span>}</li>
                          <li>2. Import questions {availableQuestions.length > 0 && <span className="text-green-400">✓ ({availableQuestions.length})</span>}</li>
                          <li>3. Create a session</li>
                          <li>4. Share room code with players</li>
                          <li>5. Ask questions (random or specific)!</li>
                        </ol>
                      </div>
                    ) : (
                      <div>
                        <p>Session is ready! Players can join with room code: <span className="font-mono text-dh-primary">{roomCode}</span></p>
                        <p className="text-sm mt-2">Click "Start Random Question" to begin the first round</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

          <div className="dh-card p-4">
            <h2 className="mb-2 font-display text-lg uppercase tracking-wider">Lobby ({players.length})</h2>
            <ul className="space-y-1">
              {players.map((p) => (
                <li key={p.playerId} className="flex items-center justify-between rounded-md border border-white/10 bg-black/40 px-3 py-2">
                  <span>{p.name}</span>
                  <span className="font-mono text-white/80">{p.score ?? 0}</span>
                </li>
              ))}
              {players.length === 0 && <p className="text-white/60">No players connected.</p>}
            </ul>
            {/* Question Management */}
            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm uppercase tracking-wider text-white/80">
                  Question Pool
                </h3>
                <NeonButton 
                  onClick={fetchAvailableQuestions}
                  size="sm"
                  variant="secondary"
                  disabled={!quizId}
                >
                  📋 View All
                </NeonButton>
              </div>
              
              {quizId && availableQuestions.length > 0 && (
                <div className="rounded-lg bg-black/40 p-3">
                  <p className="text-sm text-white/70 mb-2">Available Questions</p>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-lg text-dh-primary">{availableQuestions.length}</span>
                    <div className="text-xs text-white/50">
                      {Array.from(new Set(availableQuestions.map(q => q.roundId))).filter(Boolean).length} rounds
                    </div>
                  </div>
                </div>
              )}
              
              <form onSubmit={onUpload} className="rounded-md border border-white/10 bg-black/40 p-3">
                <label className="mb-2 block text-sm text-white/70">Import New Questions</label>
                <input name="file" type="file" accept=".csv,.xlsx,.xls,.txt" className="w-full text-sm mb-2" />
                <div className="text-right">
                  <NeonButton type="submit" disabled={uploadState.busy} size="sm">
                    {uploadState.busy ? 'Uploading…' : 'Upload'}
                  </NeonButton>
                </div>
                {uploadState.msg && <p className="mt-2 text-xs text-white/70">{uploadState.msg}</p>}
              </form>
            </div>
          </div>
        </div>
        </>
        )}

        {/* Question Selector Modal */}
        {showQuestionSelector && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm">
            <div className="dh-card mx-4 max-w-4xl max-h-[80vh] overflow-hidden p-6">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-xl font-semibold">Select Question</h3>
                <button 
                  onClick={() => setShowQuestionSelector(false)}
                  className="text-white/60 hover:text-white"
                >
                  ✕
                </button>
              </div>
              
              <div className="mb-4 text-sm text-white/70">
                Choose a specific question to ask, or close this dialog and use "Random Question" instead.
              </div>
              
              <div className="max-h-96 overflow-y-auto">
                {availableQuestions.length > 0 ? (
                  <div className="space-y-3">
                    {availableQuestions.map((q) => (
                      <div 
                        key={q.id}
                        className="rounded-lg border border-white/10 bg-black/40 p-4 hover:bg-black/60 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="mb-2 flex items-center gap-2">
                              <span className="rounded-full bg-dh-primary/20 px-2 py-1 text-xs font-mono text-dh-primary">
                                {q.roundId || 'Question'}
                              </span>
                              <span className="rounded-full bg-dh-secondary/20 px-2 py-1 text-xs font-bold text-dh-secondary">
                                {q.points || 10} pts
                              </span>
                              <span className="text-xs text-white/50">ID: {q.questionId || q.id}</span>
                            </div>
                            <p className="text-white">{q.text || q.questionText || 'Question text not found'}</p>
                          </div>
                          <NeonButton 
                            onClick={() => startSpecificQuestion(q.id)}
                            size="sm"
                          >
                            Use This
                          </NeonButton>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-white/60 mb-4">No questions found for this quiz.</p>
                    <p className="text-sm text-white/40">
                      Make sure you have imported questions for Quiz ID: <span className="font-mono text-dh-primary">{quizId}</span>
                    </p>
                  </div>
                )}
              </div>
              
              <div className="mt-6 flex justify-end">
                <NeonButton 
                  onClick={() => setShowQuestionSelector(false)}
                  variant="secondary"
                >
                  Close
                </NeonButton>
              </div>
            </div>
          </div>
        )}

        {/* Quiz Selector Modal */}
        {showQuizSelector && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm">
            <div className="dh-card mx-4 w-full max-w-2xl max-h-[80vh] overflow-auto p-6">
              <div className="mb-6 text-center">
                <h2 className="dh-gradient-header mb-2 text-xl inline-block px-4 py-2 rounded-lg">
                  📋 Select Existing Quiz
                </h2>
                <p className="text-sm text-white/60">
                  Choose from your previously created quizzes
                </p>
              </div>
              
              <div className="space-y-3 mb-6">
                {existingQuizzes.length > 0 ? (
                  existingQuizzes.map((quiz, index) => (
                    <div key={quiz.id || index} className="border border-white/10 rounded-lg p-4 hover:border-dh-primary/50 transition-colors cursor-pointer group" onClick={() => selectQuiz(quiz.id)}>
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <span className="font-mono text-dh-primary font-semibold">
                              {quiz.id}
                            </span>
                            <span className="rounded-full bg-dh-secondary/20 px-2 py-1 text-xs font-bold text-dh-secondary">
                              {quiz.questionCount || 0} questions
                            </span>
                            {quiz.createdAt && (
                              <span className="text-xs text-white/50">
                                Created: {new Date(quiz.createdAt).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                          {quiz.description && (
                            <p className="text-sm text-white/70">{quiz.description}</p>
                          )}
                          {quiz.lastUsed && (
                            <p className="text-xs text-white/50 mt-1">
                              Last used: {new Date(quiz.lastUsed).toLocaleString()}
                            </p>
                          )}
                        </div>
                        <div className="ml-4 opacity-0 group-hover:opacity-100 transition-opacity">
                          <NeonButton size="sm">
                            Select Quiz
                          </NeonButton>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <div className="text-4xl mb-4">📝</div>
                    <p className="text-white/60 mb-2">No quizzes found</p>
                    <p className="text-sm text-white/40">
                      Create your first quiz by importing questions with a new Quiz ID
                    </p>
                  </div>
                )}
              </div>
              
              <div className="flex justify-between items-center pt-4 border-t border-white/10">
                <div className="text-sm text-white/50">
                  💡 Tip: You can also create a new quiz by entering a new Quiz ID manually
                </div>
                <NeonButton 
                  onClick={() => setShowQuizSelector(false)}
                  variant="secondary"
                >
                  Cancel
                </NeonButton>
              </div>
            </div>
          </div>
        )}

        {/* End Session Confirmation Modal */}
        {showEndConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm">
            <div className="dh-card mx-4 max-w-md p-6">
              <div className="mb-4 text-center">
                <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-red-500/20">
                  <span className="text-2xl">⚠️</span>
                </div>
                <h3 className="mb-2 text-xl font-semibold">End Session?</h3>
                <p className="text-white/70">
                  This will permanently end the quiz session and disconnect all players.
                </p>
              </div>
              
              <div className="mb-6 space-y-2 rounded-lg bg-black/40 p-4">
                <div className="flex justify-between text-sm">
                  <span className="text-white/60">Room Code:</span>
                  <span className="font-mono text-dh-primary">{roomCode}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-white/60">Players Connected:</span>
                  <span className="font-bold">{players.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-white/60">Active Question:</span>
                  <span>{question ? 'Yes' : 'No'}</span>
                </div>
              </div>
              
              <div className="flex gap-3">
                <NeonButton 
                  onClick={() => setShowEndConfirm(false)}
                  variant="secondary"
                  className="flex-1"
                >
                  Cancel
                </NeonButton>
                <NeonButton 
                  onClick={endSession}
                  variant="danger"
                  className="flex-1"
                >
                  End Session
                </NeonButton>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
