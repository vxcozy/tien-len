'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { unlockSound } from '../../lib/sounds';
import { useMultiplayerStore } from '../../stores/multiplayer-store';
import { MoonlitScene } from './moonlit-scene';

export function TableEntry({ code, invalid }: { code?: string; invalid?: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const joining = useRef(false);

  useEffect(() => () => {
    if (joining.current) {
      joining.current = false;
      useMultiplayerStore.getState().disconnect();
    }
  }, []);

  async function enter(name: string) {
    if (joining.current) return;
    joining.current = true;
    setPending(true);
    setError('');
    void unlockSound();
    const store = useMultiplayerStore.getState();
    const connected = await store.connect(name.trim() || undefined);
    const room = connected && joining.current && await store.enterTableForTwo(code);
    if (!joining.current) return;
    joining.current = false;
    if (room) {
      router.replace(`/lobby/${room}`);
      return;
    }
    setError(useMultiplayerStore.getState().error || 'Could not reach the table. Try again.');
    setPending(false);
  }

  return (
    <main className="together">
      <section className="moon-ticket">
        <MoonlitScene />
        <div className="moon-ticket-body">
          <h1>Table for Two</h1>
          {invalid ? (
            <p role="alert">This invitation is incomplete. Ask for a new link.</p>
          ) : (
            <form onSubmit={e => {
              e.preventDefault();
              void enter(String(new FormData(e.currentTarget).get('name') ?? ''));
            }}>
              <p>{code ? 'Someone saved you a seat at Moonlit Harbor.' :
                'Start a game at Moonlit Harbor and send the second seat to someone special.'}</p>
              {code && <p className="moon-code">Room {code}</p>}
              <label htmlFor="table-name">Your name <small>(optional)</small></label>
              <input id="table-name" name="name" autoComplete="nickname" maxLength={20}
                placeholder="Use a guest name" disabled={pending} />
              {error && <p role="alert">{error}</p>}
              <button className="btn-primary" disabled={pending}>
                {pending ? 'Taking your seat…' : code ? 'Join the table' : 'Create a table'}
              </button>
            </form>
          )}
          <Link href="/lobby">Back to multiplayer</Link>
        </div>
      </section>
    </main>
  );
}
