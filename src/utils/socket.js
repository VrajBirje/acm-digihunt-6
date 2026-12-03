import { io } from 'socket.io-client';
import { useEffect, useMemo, useRef, useState } from 'react';

export function createSocket({ role = 'player', token } = {}) {
  const url = import.meta.env.VITE_WS_URL;
  if (!url) {
    console.warn('VITE_WS_URL not set; socket disabled.');
    return null;
  }
  const opts = {
    path: '/socket.io',
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: 3,
    reconnectionDelay: 2000,
    timeout: 20000,
    forceNew: false, // Allow reusing connections
    auth: { role, token },
    withCredentials: true, // Enable cookies for session persistence
  };
  
  // In dev, allow both transports but prefer polling initially
  if (import.meta.env.PROD) {
    opts.transports = ['websocket'];
  } else {
    opts.transports = ['polling', 'websocket'];
    opts.upgrade = true; // Allow upgrade but with better session handling
  }
  const socket = io(url, opts);
  return socket;
}

export function useSocket({ role = 'player', token } = {}) {
  const socket = useMemo(() => {
    // For admin role, we need a Firebase ID token
    if (role === 'admin' && !token) {
      console.log('[socket] Admin role requires Firebase ID token, not creating socket');
      return null;
    }
    return createSocket({ role, token });
  }, [role, token]);
  
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!socket) {
      setConnected(false);
      if (role === 'admin' && !token) {
        setError('Admin token required');
      }
      return;
    }
    
    const onConnect = () => {
      console.log('[socket] Connected with ID:', socket.id);
      setConnected(true);
      setError(null);
    };
    
    const onDisconnect = (reason) => {
      console.log('[socket] Disconnected:', reason);
      setConnected(false);
    };
    
    const onError = (e) => {
      console.warn('[socket] Error:', e?.message || e);
      setError(e?.message || 'socket-error');
    };

    // Add event listeners
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onError);
    
    // Connect if not already connected
    if (!socket.connected) {
      socket.connect();
    }
    
    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onError);
      socket.disconnect();
    };
  }, [socket]);

  return { socket, connected, error };
}