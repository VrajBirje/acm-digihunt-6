import { genCode, nowMs } from './utils.js';
import { randomUUID } from 'crypto';
import { createSessionDoc, endSession, incrementScore, listQuestionPool, upsertPlayer, writeRoundSummary } from './firestore.js';
import { MAX_PLAYERS } from './constants.js';

// Runtime store
const sessions = new Map();
// session = { roomCode, quizId, status, players: Map(playerId=>{name,score}), askedIds:[], current:{ questionId, questionText, points, roundId, startMs }, buzzes:[], buzzed: Set }

import { admin } from './firestore.js';

export function attachSocketHandlers(io) {
  io.use(async (socket, next) => {
    const { role, token } = socket.handshake.auth || {};
    
    socket.data.role = role || 'player';
    
    // Only check token for admin role
    if (role === 'admin') {
      if (!token) {
        return next(new Error('unauthorized'));
      }
      
      try {
        const decodedToken = await admin.auth().verifyIdToken(token);
        socket.data.adminUid = decodedToken.uid;
        socket.data.adminEmail = decodedToken.email;
      } catch (error) {
        return next(new Error('unauthorized'));
      }
    }
    next();
  });

  io.on('connection', (socket) => {
    // Admin creates a session
    socket.on('admin:createSession', async ({ quizId }, ack) => {
      try {
        if (socket.data.role !== 'admin') return ack?.({ ok: false, error: 'unauthorized' });
        let roomCode;
        do { roomCode = genCode(6); } while (sessions.has(roomCode));
        await createSessionDoc(roomCode, quizId);
        sessions.set(roomCode, { roomCode, quizId, status: 'active', players: new Map(), askedIds: [], current: null, buzzes: [], buzzed: new Set() });
        ack?.({ ok: true, roomCode });
      } catch (e) {
        ack?.({ ok: false, error: e.message });
      }
    });

    // Board join
    socket.on('board:join', ({ roomCode }, ack) => {
      const s = sessions.get(roomCode);
      socket.join(roomCode);
      if (!s) return ack?.({ ok: true, snapshot: { players: [] } });
      const players = Array.from(s.players.entries()).map(([playerId, p]) => ({ playerId, name: p.name, score: p.score || 0 }));
      const snapshot = { 
        players, 
        buzzes: s.buzzes, 
        roundId: s.current?.roundId, 
        question: s.current ? { 
          questionId: s.current.questionId, 
          questionText: s.current.questionText, 
          points: s.current.points, 
          roundId: s.current.roundId,
          originalRoundId: s.current.originalRoundId,
          answers: s.current.answers || []
        } : undefined 
      };
      

      ack?.({ ok: true, snapshot });
    });

    // Player join
    socket.on('player:join', async ({ roomCode, name, playerId }, ack) => {
      const s = sessions.get(roomCode);
      if (!s) return ack?.({ ok: false, error: 'ROOM_NOT_FOUND' });
      if (s.status !== 'active') return ack?.({ ok: false, error: 'SESSION_ENDED' });
      
      // Check if player limit is reached (excluding rejoining players)
      const isRejoiningPlayer = s.players.has(playerId);
      if (!isRejoiningPlayer && s.players.size >= MAX_PLAYERS) {
        return ack?.({ ok: false, error: 'SESSION_FULL' });
      }
      
      const nm = String(name || '').trim();
      if (!/^[A-Za-z0-9 ]{2,20}$/.test(nm)) return ack?.({ ok: false, error: 'INVALID_NAME' });
      // name uniqueness
      const taken = Array.from(s.players.values()).some((p) => p.name.toLowerCase() === nm.toLowerCase() && p.id !== playerId);
      if (taken) return ack?.({ ok: false, error: 'NAME_TAKEN' });
      s.players.set(playerId, { id: playerId, name: nm, score: (s.players.get(playerId)?.score) || 0 });
      await upsertPlayer(roomCode, { playerId, name: nm, score: s.players.get(playerId).score });
      socket.join(roomCode);
      socket.data.playerId = playerId;
      ack?.({ ok: true, playerId });
      const lobby = { players: Array.from(s.players.values()).map(({ id, name, score }) => ({ playerId: id, name, score })) };
      io.to(roomCode).emit('lobby:update', lobby);
    });

    // Admin start question
    socket.on('admin:startQuestion', async ({ roomCode, random, questionId }, ack) => {
      try {
        if (socket.data.role !== 'admin') return ack?.({ ok: false, error: 'unauthorized' });
        const s = sessions.get(roomCode);
        if (!s) return ack?.({ ok: false, error: 'SESSION_NOT_FOUND' });
        // pick question
        let q;
        if (random) {
          const pool = await listQuestionPool(s.quizId, s.askedIds);
          if (pool.length === 0) return ack?.({ ok: false, error: 'POOL_EMPTY' });
          q = pool[Math.floor(Math.random() * pool.length)];
        } else {
          const pool = await listQuestionPool(s.quizId, []);
          const specificQ = pool.find(item => item.id === questionId);
          q = specificQ || { id: questionId, text: 'Question not found', points: 10 };
        }
        
        const roundId = randomUUID();
        const questionText = q.text || 'Question text not available';
        
        // Validate we have actual question content
        if (!q.text || q.text.trim() === '') {
          console.error('[sockets] Question missing text field:', q);
          return ack?.({ ok: false, error: 'INVALID_QUESTION_TEXT' });
        }
        
        s.current = { 
          questionId: q.id, 
          questionText, 
          points: q.points || 10, 
          roundId, 
          startMs: nowMs(),
          originalRoundId: q.roundId, // Keep original round from database
          answers: Array.isArray(q.answers) ? q.answers : []
        };
        s.buzzes = [];
        s.buzzed = new Set();
        s.askedIds.push(q.id);
        
        const questionData = { 
          questionId: q.id, 
          questionText, 
          points: q.points || 10, 
          roundId,
          originalRoundId: q.roundId,
          answers: Array.isArray(q.answers) ? q.answers : []
        };
        

        
        io.to(roomCode).emit('question:started', questionData);
        ack?.({ ok: true, ...questionData });
      } catch (e) { ack?.({ ok: false, error: e.message }); }
    });

    // Player buzz
    socket.on('player:buzz', ({ roomCode, roundId }, ack) => {
      const s = sessions.get(roomCode);
      if (!s || !s.current) return ack?.({ accepted: false, reason: 'ROUND_NOT_ACTIVE' });
      if (roundId !== s.current.roundId) return ack?.({ accepted: false, reason: 'ROUND_MISMATCH' });
  const pid = socket.data.playerId;
      // Client must include playerId: add minimal check
      if (!pid || !s.players.has(pid)) return ack?.({ accepted: false, reason: 'INVALID_PLAYER' });
      if (s.buzzed.has(pid)) return ack?.({ accepted: false, reason: 'ALREADY_BUZZED' });
      const deltaMs = nowMs() - s.current.startMs;
      const order = s.buzzes.length + 1;
      s.buzzed.add(pid);
      const entry = { playerId: pid, name: s.players.get(pid).name, deltaMs, order };
      s.buzzes.push(entry);
      io.to(roomCode).emit('buzz:update', { buzzes: s.buzzes });
      ack?.({ accepted: true, order, deltaMs });
    });

    // Admin mark answer
    socket.on('admin:markAnswer', async ({ roomCode, playerId, correct, points }, ack) => {
      try {
        if (socket.data.role !== 'admin') return ack?.({ ok: false, error: 'unauthorized' });
        const s = sessions.get(roomCode);
        if (!s || !s.current) return ack?.({ ok: false, error: 'NO_ACTIVE_QUESTION' });
        const p = s.players.get(playerId);
        if (!p) return ack?.({ ok: false, error: 'INVALID_PLAYER' });
        const pts = points ?? s.current.points ?? 0;
        if (correct) {
          p.score = (p.score || 0) + pts;
          await incrementScore(roomCode, playerId, pts);
        } else {
          // Apply incorrect points if provided (can be negative or positive), default 0
          const missDelta = Number.isFinite(pts) ? pts : 0;
          if (missDelta) {
            p.score = (p.score || 0) + missDelta;
            await incrementScore(roomCode, playerId, missDelta);
          }
          // On incorrect, drop this player's first buzz from the queue (advance to next)
          const idx = s.buzzes.findIndex(b => b.playerId === playerId);
          if (idx >= 0) {
            s.buzzes.splice(idx, 1);
            // Re-number orders
            s.buzzes = s.buzzes.map((b, i) => ({ ...b, order: i + 1 }));
            io.to(roomCode).emit('buzz:update', { buzzes: s.buzzes });
          }
        }
        const players = Array.from(s.players.values()).map(({ id, name, score }) => ({ playerId: id, name, score }));
        io.to(roomCode).emit('scoreboard:update', { players });
        ack?.({ ok: true });
      } catch (e) { ack?.({ ok: false, error: e.message }); }
    });

    // Admin next/clear
    socket.on('admin:nextQuestion', async ({ roomCode }, ack) => {
      try {
        if (socket.data.role !== 'admin') return ack?.({ ok: false, error: 'unauthorized' });
        const s = sessions.get(roomCode);
        if (!s) return ack?.({ ok: false, error: 'SESSION_NOT_FOUND' });
        if (s.current) {
          await writeRoundSummary(roomCode, { roundId: s.current.roundId, questionId: s.current.questionId, startedAt: new Date(s.current.startMs), buzzes: s.buzzes });
        }
        s.current = null;
        s.buzzes = [];
        s.buzzed = new Set();
        io.to(roomCode).emit('question:cleared', {});
        ack?.({ ok: true });
      } catch (e) { ack?.({ ok: false, error: e.message }); }
    });

    // Admin clear question
    socket.on('admin:clearQuestion', ({ roomCode }, ack) => {
      try {
        if (socket.data.role !== 'admin') return ack?.({ ok: false, error: 'unauthorized' });
        const s = sessions.get(roomCode);
        if (!s) return ack?.({ ok: false, error: 'SESSION_NOT_FOUND' });
        
        s.current = null;
        s.buzzes = [];
        s.buzzed = new Set();
        
        io.to(roomCode).emit('question:cleared', {});
        ack?.({ ok: true });
      } catch (e) { 
        ack?.({ ok: false, error: e.message }); 
      }
    });

    // Admin end
    socket.on('admin:endSession', async ({ roomCode }, ack) => {
      try {
        if (socket.data.role !== 'admin') return ack?.({ ok: false, error: 'unauthorized' });
        await endSession(roomCode);
        sessions.delete(roomCode);
        io.to(roomCode).emit('session:ended', {});
        ack?.({ ok: true });
      } catch (e) { ack?.({ ok: false, error: e.message }); }
    });
  });
}
