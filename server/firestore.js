import admin from 'firebase-admin';

let mock = null;

// Export admin for use in authentication
export { admin };

export function initFirebase() {
  if (admin.apps.length || mock) return admin.apps.length ? admin.app() : mock;
  const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = process.env;
  
  console.log('[firestore] Init check:', { 
    hasProjectId: !!FIREBASE_PROJECT_ID, 
    hasClientEmail: !!FIREBASE_CLIENT_EMAIL, 
    hasPrivateKey: !!FIREBASE_PRIVATE_KEY?.slice(0, 50) 
  });
  
  if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) {
    console.warn('[firestore] Missing Firebase env vars. Using mock database (local dev only).');
    mock = {
      _sessions: new Map(),
      _players: new Map(),
      _questions: new Map(),
      collection(name) {
        const store = name === 'sessions'
          ? this._sessions
          : name === 'quizzes'
            ? this._questions
            : new Map();
        return {
          doc: (id) => ({
            id,
            set: async (data) => { store.set(id, data); },
            get: async () => {
              const data = store.get(id);
              return { exists: !!data, data: () => data || {} };
            },
            collection: (sub) => {
              const subKey = `${id}_${sub}`;
              if (!this[subKey]) this[subKey] = new Map();
              return {
                doc: (sid) => ({
                  id: sid,
                  set: async (data) => { this[subKey].set(sid, data); },
                  get: async () => {
                    const data = this[subKey].get(sid);
                    return { exists: !!data, data: () => data || {} };
                  },
                }),
                get: async () => ({
                  forEach: (fn) => {
                    this[subKey].forEach((data, id) => fn({ id, data: () => data }));
                  },
                }),
              };
            },
          }),
        };
      },
      runTransaction: async (fn) => {
        const tx = {
          get: async (ref) => {
            const data =
              this._sessions.get(ref.id) ||
              this._players.get(ref.id);
            return { exists: !!data, data: () => data || {} };
          },
          set: (ref, data) => {
            if (this._sessions.has(ref.id)) {
              this._sessions.set(ref.id, data);
            } else {
              this._players.set(ref.id, data);
            }
          },
        };
        return fn(tx);
      },
      FieldValue: { serverTimestamp: () => new Date() },
    };    return mock;
  }
  
  try {
    const privateKey = FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n');
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: FIREBASE_PROJECT_ID,
        clientEmail: FIREBASE_CLIENT_EMAIL,
        privateKey: privateKey,
      }),
    });
    console.log('[firestore] Successfully connected to Firebase project:', FIREBASE_PROJECT_ID);
    return admin.app();
  } catch (error) {
    console.error('[firestore] Failed to initialize Firebase:', error.message);
    throw error;
  }
}

export function db() {
  return mock ? mock : admin.firestore();
}

function serverTs() {
  return mock ? new Date() : admin.firestore.FieldValue.serverTimestamp();
}

export async function createSessionDoc(roomCode, quizId) {
  const ref = db().collection('sessions').doc(roomCode);
  const existing = await ref.get();
  if (existing.exists) {
    throw new Error(`Session ${roomCode} already exists`);
  }
  const data = { quizId, roomCode, status: 'active', askedQuestionIds: [], currentQuestionId: null, roundId: null, createdAt: serverTs(), endedAt: null };
  await ref.set(data);
  return ref;
}
export async function endSession(roomCode) {
  await db().collection('sessions').doc(roomCode).set({ status: 'ended', endedAt: serverTs() }, { merge: true });
}

export async function upsertPlayer(roomCode, player) {
  const ref = db().collection('sessions').doc(roomCode).collection('players').doc(player.playerId);
  await ref.set({ name: player.name, score: player.score ?? 0, connected: true, lastSeen: serverTs() }, { merge: true });
}

export async function incrementScore(roomCode, playerId, points = 0) {
  const playerRef = db().collection('sessions').doc(roomCode).collection('players').doc(playerId);
  if (mock) return; // no-op
  await db().runTransaction(async (tx) => {
    const snap = await tx.get(playerRef);
    const curr = snap.exists ? snap.data().score || 0 : 0;
    tx.set(playerRef, { score: curr + points }, { merge: true });
  });
}

export async function listQuestionPool(quizId, excludeIds = []) {
  if (mock) return [{ id: 'q1', text: 'Demo question?', points: 10 }];
  const qs = await db().collection('quizzes').doc(quizId).collection('questions').get();
  const items = [];
  qs.forEach((d) => { 
    if (!excludeIds.includes(d.id)) {
      items.push({ id: d.id, ...d.data() });
    }
  });
  return items;
}

export async function writeRoundSummary(roomCode, round) {
  const ref = db().collection('sessions').doc(roomCode).collection('rounds').doc(round.roundId);
  await ref.set({ ...round, endedAt: serverTs() });
}
