import { io, type Socket } from 'socket.io-client';

const isLocal = (host: string) => host === 'localhost' || host.endsWith('.localhost') ||
  /^127\.\d+\.\d+\.\d+$/.test(host) || host === '[::1]';

export function gameServerUrl(configured: string | undefined, origin: string): string {
  const page = new URL(origin);
  const local = isLocal(page.hostname);
  const url = configured?.trim() || (local ? 'http://localhost:3001' : '');
  // The combined room preview explicitly serves Socket.IO on the page origin.
  if (url === '/') return origin;
  const unavailable = 'Multiplayer is unavailable. Try again later or play Solo.';
  let server: URL;
  try {
    server = new URL(url);
  } catch {
    throw new Error(unavailable);
  }
  const secure = server.protocol === 'https:' || server.protocol === 'wss:';
  const plain = server.protocol === 'http:' || server.protocol === 'ws:';
  if ((!local && isLocal(server.hostname)) || !(secure || (plain && page.protocol === 'http:'))) {
    throw new Error(unavailable);
  }
  return url;
}

// The multiplayer store owns this socket and attaches its listeners before connecting.
export function createSocket(token: string): Socket {
  return io(gameServerUrl(process.env.NEXT_PUBLIC_SOCKET_URL, window.location.origin), {
    autoConnect: false,
    auth: { token },
    transports: ['polling', 'websocket'],
    timeout: 8000,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });
}
