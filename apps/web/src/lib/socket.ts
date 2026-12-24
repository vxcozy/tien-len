import { io, type Socket } from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL ?? 'http://localhost:3001';

// The multiplayer store owns this socket and attaches its listeners before connecting.
export function createSocket(token: string): Socket {
  return io(SOCKET_URL, {
    autoConnect: false,
    auth: { token },
    transports: ['polling', 'websocket'],
    timeout: 8000,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });
}
