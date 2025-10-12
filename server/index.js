import dotenv from 'dotenv';
dotenv.config(); // Load .env from server directory
import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';
import { attachSocketHandlers } from './sockets.js';
import { importRouter } from './import.js';
import { initFirebase } from './firestore.js';

const app = express();
const origins = (process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['http://localhost:5173']).map((o) => o.trim());
const corsOptions = { origin: origins, credentials: true };
app.use(cors(corsOptions));
app.use(express.json());

app.get('/api/health', (req, res) => {
  console.log('[server] Health check requested');
  res.json({ ok: true });
});
app.use('/api', importRouter);
console.log('[server] Import router registered at /api');

const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: { origin: origins, credentials: true, methods: ['GET', 'POST'] },
  path: '/socket.io',
  transports: ['polling', 'websocket'],
  allowEIO3: true,
  // Enhanced session management
  cookie: {
    name: 'io',
    httpOnly: true,
    sameSite: 'lax'
  },
  serveClient: false,
  pingTimeout: 60000,
  pingInterval: 25000,
});

initFirebase();

// Add middleware to handle session validation
io.engine.on('initial_headers', (headers, req) => {
  headers['Access-Control-Allow-Credentials'] = 'true';
});

// Better session handling
io.engine.on('headers', (headers, req) => {
  headers['Access-Control-Allow-Credentials'] = 'true';
});

attachSocketHandlers(io);

// Enhanced diagnostics and session management
io.engine.on('connection_error', (err) => {
  console.warn('[engine.io] connection_error', err.code, err.message, err.context);
});

// Handle client connections with better session tracking
io.on('connection', (socket) => {
  console.log('[socket.io] Client connected:', socket.id, 'Role:', socket.data?.role || 'player');
  
  socket.on('disconnect', (reason) => {
    console.log('[socket.io] Client disconnected:', socket.id, 'Reason:', reason);
  });
  
  socket.on('error', (error) => {
    console.log('[socket.io] Socket error:', socket.id, error);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server listening on :${PORT}`);
});
