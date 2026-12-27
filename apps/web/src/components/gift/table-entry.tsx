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

  async function enter(form: FormData) {
    if (joining.current) return;
    joining.current = true;
    setPending(true);
    setError('');
    void unlockSound();
    const name = String(form.get('name') ?? '');
    const format = Number(form.get('format'));
    const bestOf = format === 3 || format === 5 ? format : undefined;
    const room = await useMultiplayerStore.getState().enterTableForTwo(code, name, bestOf);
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
              void enter(new FormData(e.currentTarget));
            }}>
              <p>{code ? 'Someone saved you a seat at Moonlit Harbor.' :
                'Start a game at Moonlit Harbor and send the second seat to someone special.'}</p>
              {code && <p className="moon-code">Room {code}</p>}
              {!code && <DateNightFormat disabled={pending} />}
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

export function DateNightFormat({ disabled }: { disabled: boolean }) {
  return (
    <fieldset className="date-format" disabled={disabled}>
      <legend>Date Night</legend>
      <div>
        {[1, 3, 5].map(count => (
          <label key={count}>
            <input type="radio" name="format" value={count} defaultChecked={count === 3} />
            <span>{count === 1 ? 'Single' : `Best of ${count}`}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
