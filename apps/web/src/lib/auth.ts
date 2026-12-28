import { decodeJwt } from 'jose';

type Session = { renewable?: boolean; token: string; userId: string; name: string };
const storageKey = 'tienlen_session';

export async function getOrCreateToken(name?: string): Promise<Session> {
  const requestedName = name?.trim();
  try {
    const stored = typeof window !== 'undefined' && localStorage.getItem(storageKey);
    if (stored) {
      const session: Session = JSON.parse(stored);
      const { exp } = decodeJwt(session.token);
      if (session.renewable && exp && exp * 1000 > Date.now() && (!requestedName || requestedName === session.name)) {
        return session;
      }
    }
  } catch {
    // Storage can be unavailable in private browsing. A fresh session still works.
  }

  const response = await fetch('/api/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: requestedName || `Player${Math.floor(Math.random() * 9999)}` }),
    signal: AbortSignal.timeout(8000),
  });
  if (response.status === 503) throw new Error('Multiplayer is unavailable. Try again later or play Solo.');
  if (!response.ok) throw new Error('Could not start a multiplayer session. Please try again.');
  const session: Session = await response.json();
  try {
    if (typeof window !== 'undefined') localStorage.setItem(storageKey, JSON.stringify(session));
  } catch {
    // The active socket retains its token for reconnects until the page reloads.
  }
  return session;
}

export function clearAuth(): void {
  try {
    if (typeof window !== 'undefined') localStorage.removeItem(storageKey);
  } catch {
    // Storage is disabled.
  }
}
