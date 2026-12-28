'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Avatar } from '@/components/game/avatar';
import { useCollection } from '@/stores/collection-store';
import './lobby.css';
import { Harbor } from '@/components/harbor';
import { unlockSound } from '@/lib/sounds';
import { useMultiplayerStore } from '@/stores/multiplayer-store';

export default function LobbyPage() {
  const router = useRouter();
  const { connect, createRoom, enterTableForTwo, joinRoom, error, clearError, userName } = useMultiplayerStore();
  const [joinCode, setJoinCode] = useState('');
  const { profile } = useCollection();
  const [name, setName] = useState(userName ?? '');
  const [codeTouched, setCodeTouched] = useState(false);
  const invalidCode = codeTouched && joinCode.length > 0 && joinCode.length !== 6;
  const [pending, setPending] = useState<'create' | 'together' | 'join' | null>(null);

  async function enter(action: 'create' | 'together' | 'join') {
    if (pending) return;
    if (action === 'join' && joinCode.length !== 6) {
      setCodeTouched(true);
      return;
    }
    if (action === 'together') void unlockSound();
    setPending(action);
    clearError();
    let code: string | null = null;
    try {
      const playerName = name.trim() || undefined;
      if (action === 'together') {
        code = await enterTableForTwo(undefined, playerName);
      } else if (await connect(playerName)) {
        if (action === 'create') code = await createRoom();
        else if (await joinRoom(joinCode)) code = joinCode;
      }
      if (code) router.push(`/lobby/${code}`);
    } finally {
      if (!code) setPending(null);
    }
  }

  return (
    <main className="home-screen lobby">
      <Harbor showBoats />
      <div className="harbor-sheet lobby-entry">
        <header className="menu-heading">
          <button type="button" aria-label="Back to Home" onClick={() => router.push('/')} disabled={!!pending}>‹</button>
          <h1>Multiplayer</h1>
        </header>
        <div className="lobby-crew" aria-hidden="true">
          <Avatar name="Minh" size="md" />
          <Avatar name="You" portrait={profile.equipped.portrait} size="lg" mood="leading" />
          <Avatar name="Linh" size="md" mood="happy" />
        </div>
        <button type="button" className="btn-primary quick-link" disabled={!!pending}
          onClick={() => router.push('/quick')}>Quick Match</button>
        <div className="lobby-divider">or play privately</div>
        <fieldset disabled={!!pending}>
          <form onSubmit={event => { event.preventDefault(); void enter('create'); }}>
            <label htmlFor="name">Your name <small>(optional)</small></label>
            <input id="name" name="name" type="text" autoComplete="nickname" spellCheck={false}
              value={name} onChange={event => setName(event.target.value)}
              placeholder="Enter your name" maxLength={20} />
            <button type="submit" className="btn-utility">
              {pending === 'create' ? 'Creating…' : 'Create Room'}
            </button>
            <button type="button" className="moon-link" onClick={() => void enter('together')}>
              <span aria-hidden="true">♥</span> {pending === 'together' ? 'Creating…' : 'Table for Two'}
            </button>
          </form>
          <div className="lobby-divider">or join a friend</div>
          <form onSubmit={event => { event.preventDefault(); void enter('join'); }}>
            <label htmlFor="room-code">Room code</label>
            <input id="room-code" type="text" autoCapitalize="characters" autoComplete="off" spellCheck={false}
              aria-invalid={invalidCode} aria-describedby={invalidCode ? 'code-error' : undefined}
              value={joinCode} onBlur={() => setCodeTouched(true)}
              onChange={event => {
                setJoinCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
                clearError();
              }}
              placeholder="Enter 6-character code" />
            {invalidCode && <p id="code-error" role="alert">
              <span aria-hidden="true">!</span> Enter all six characters from your invite.
            </p>}
            <button type="submit" disabled={joinCode.length !== 6} className="btn-utility">
              {pending === 'join' ? 'Joining…' : 'Join Room'}
            </button>
          </form>
        </fieldset>
        {error && <p role="alert"><span aria-hidden="true">!</span> {error}</p>}
      </div>
    </main>
  );
}
