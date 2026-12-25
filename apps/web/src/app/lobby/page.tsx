'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Harbor } from '@/components/harbor';
import { unlockSound } from '@/lib/sounds';
import { useMultiplayerStore } from '@/stores/multiplayer-store';

export default function LobbyPage() {
  const router = useRouter();
  const { connect, createRoom, enterTableForTwo, joinRoom, error, clearError } = useMultiplayerStore();
  const [joinCode, setJoinCode] = useState('');
  const [name, setName] = useState('');
  const [pending, setPending] = useState<'create' | 'together' | 'join' | null>(null);

  async function enter(action: 'create' | 'together' | 'join') {
    if (pending || (action === 'join' && joinCode.length !== 6)) return;
    if (action === 'together') void unlockSound();
    setPending(action);
    clearError();
    try {
      const playerName = name.trim() || undefined;
      if (action === 'together') {
        const code = await enterTableForTwo(undefined, playerName);
        if (code) router.push(`/lobby/${code}`);
        return;
      }
      if (!(await connect(playerName))) return;
      if (action === 'create') {
        const code = await createRoom();
        if (code) router.push(`/lobby/${code}`);
      } else if (await joinRoom(joinCode)) {
        router.push(`/lobby/${joinCode}`);
      }
    } finally {
      setPending(null);
    }
  }

  return (
    <main className="home-screen">
      <Harbor />
      <div className="w-full max-w-sm rounded-[28px] border border-border bg-background/95 p-6 shadow-2xl">
        <h1 className="mb-5 text-center font-brush text-4xl font-extrabold text-gold">Multiplayer</h1>
        <fieldset disabled={pending !== null}>
          <label htmlFor="name" className="mb-1 block text-sm font-bold">Your name</label>
          <input id="name" autoComplete="nickname" value={name} onChange={e => setName(e.target.value)}
            placeholder="Enter your name" maxLength={20}
            className="mb-4 w-full rounded-xl border border-border bg-surface px-4 py-3 text-base" />
          <button className="btn-primary w-full py-3 text-lg" onClick={() => enter('create')}>
            {pending === 'create' ? 'Creating…' : 'Create Room'}
          </button>
          <button type="button" className="moon-link mt-4 w-full" onClick={() => enter('together')}>
            <span aria-hidden="true">♥</span> {pending === 'together' ? 'Creating…' : 'Table for Two'}
          </button>
          <div className="my-5 flex items-center gap-3 text-sm text-text-muted">
            <span className="h-px flex-1 bg-border" />or join a friend<span className="h-px flex-1 bg-border" />
          </div>
          <form onSubmit={e => { e.preventDefault(); void enter('join'); }}>
            <label htmlFor="room-code" className="mb-1 block text-sm font-bold">Room code</label>
            <input id="room-code" autoCapitalize="characters" autoComplete="off" spellCheck={false}
              value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
              placeholder="Enter 6-character code"
              className="mb-4 w-full rounded-xl border border-border bg-surface px-4 py-3 text-center font-mono text-lg tracking-[.25em] placeholder:font-sans placeholder:text-base placeholder:tracking-normal" />
            <button disabled={joinCode.length !== 6} className="btn-secondary w-full py-3 text-lg">
              {pending === 'join' ? 'Joining…' : 'Join Room'}
            </button>
          </form>
        </fieldset>
        {error && <p role="alert" className="mt-5 text-center text-sm font-semibold text-gold">{error}</p>}
        <button onClick={() => router.push('/')} disabled={pending !== null}
          className="mt-4 min-h-11 w-full text-sm font-bold text-text-muted">Back to Home</button>
      </div>
    </main>
  );
}
