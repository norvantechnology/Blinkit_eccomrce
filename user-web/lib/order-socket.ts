'use client';

import { io, type Socket } from 'socket.io-client';

let socket: Socket | null = null;

function apiOrigin(): string {
  // Prefer explicit socket/API host; local Next proxy uses relative `/api/v1`.
  const explicit =
    process.env.NEXT_PUBLIC_SOCKET_URL ||
    process.env.NEXT_PUBLIC_API_ORIGIN ||
    '';
  if (explicit) return explicit.replace(/\/$/, '');
  const base = process.env.NEXT_PUBLIC_API_URL || '';
  if (base.startsWith('http')) {
    try {
      const u = new URL(base);
      return `${u.protocol}//${u.host}`;
    } catch {
      /* fall through */
    }
  }
  if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
    return 'http://127.0.0.1:4000';
  }
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  return 'http://127.0.0.1:4000';
}

export function getOrderSocket(): Socket {
  if (socket?.connected) return socket;
  if (!socket) {
    socket = io(apiOrigin(), {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });
  } else if (!socket.connected) {
    socket.connect();
  }
  return socket;
}

export function joinOrderRoom(orderId: string, onStatus: (payload: unknown) => void): () => void {
  if (!orderId || typeof window === 'undefined') return () => undefined;
  const s = getOrderSocket();
  const handler = (payload: unknown) => {
    onStatus(payload);
  };
  s.emit('order:join', orderId);
  s.on('order:status', handler);
  return () => {
    s.emit('order:leave', orderId);
    s.off('order:status', handler);
  };
}
