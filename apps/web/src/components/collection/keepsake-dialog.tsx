'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import type { ClientGameState } from '@tienlen/shared';
import { albumLimit, captionLimit, keepsakeFor, type Keepsake } from '../../lib/keepsakes';
import { downloadPostcard } from '../../lib/download-postcard';
import { collection, useCollection } from '../../stores/collection-store';
import { KeepsakeCard } from './keepsake-card';

export function KeepNight({ state, kept }: { state: ClientGameState; kept: boolean }) {
  const [preview, setPreview] = useState<Keepsake | null>(null);
  const card = keepsakeFor(state);
  if (!card) return null;
  return (
    <>
      <button className="keep-night" type="button" aria-haspopup="dialog"
        onClick={() => setPreview({ ...card, playedAt: card.playedAt || Date.now() })}>
        <span aria-hidden="true">♥</span> {kept ? 'View keepsake' : 'Make a keepsake'}
      </button>
      {preview && <KeepsakeDialog source={preview} onClose={() => setPreview(null)} />}
    </>
  );
}

export function KeepsakeDialog({ source, inAlbum, onClose }: {
  source: Keepsake; inAlbum?: boolean; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const art = useRef<SVGSVGElement>(null);
  const { profile, saved } = useCollection();
  const [caption, setCaption] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const kept = profile.keepsakes.find(item => item.matchId === source.matchId);
  const card = kept ?? { ...source, caption: caption.trim() };
  const full = profile.keepsakes.length >= albumLimit;

  useLayoutEffect(() => {
    dialog.current?.showModal();
    if (matchMedia('(pointer: fine)').matches) dialog.current?.querySelector('input')?.focus({ preventScroll: true });
  }, []);

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch {
      setError('Couldn’t complete that action. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog className="keepsake-dialog" ref={dialog} aria-label="Moonlit Harbor keepsake" onClose={onClose}>
      <header className="menu-heading">
        <h2>{kept ? 'Our keepsake' : 'Make a keepsake'}</h2>
        <form method="dialog"><button aria-label="Close keepsake">×</button></form>
      </header>
      <KeepsakeCard ref={art} card={card} />
      <form className="keepsake-tools" onSubmit={event => {
        event.preventDefault();
        if (!full && !kept) void run(() => collection.keep(card));
      }}>
        {!kept && (
          <label>
            <span>A line to remember <small>{caption.length}/{captionLimit}</small></span>
            <input type="text" value={caption} placeholder="My favorite seat is next to you."
              disabled={busy} maxLength={captionLimit} autoComplete="off" dir="auto"
              onChange={event => setCaption(event.target.value)} />
          </label>
        )}
        <p role="status">
          {kept ? (saved ? 'Saved in Collection → Keepsakes on this browser.' : 'Kept in this tab only. Download a copy before you leave.')
            : full ? 'Your album is full. Download the image or remove a keepsake to make room.'
            : saved ? 'The album stays in this browser. Your partner won’t see your line.'
            : 'Storage is unavailable. You can keep this in the current tab or download it.'}
        </p>
        {error && <p role="alert">{error}</p>}
        {confirm && kept ? (
          <>
            <p>Remove this keepsake from your album?</p>
            <div className="keepsake-actions">
              <button type="button" className="btn-utility" disabled={busy} onClick={() => setConfirm(false)}>Cancel</button>
              <button type="button" className="btn-secondary" disabled={busy} onClick={() => run(async () => {
                await collection.removeKeepsake(kept.matchId);
                onClose();
              })}>Remove</button>
            </div>
          </>
        ) : (
          <div className="keepsake-actions">
            {!kept && !full && <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? 'Working…' : saved ? 'Save to album' : 'Keep in tab'}</button>}
            <button type="button" className={kept || full ? 'btn-primary' : 'btn-utility'} disabled={busy}
              onClick={() => run(() => downloadPostcard(art.current!))}>Download PNG</button>
            {kept && inAlbum && <button type="button" className="btn-utility" disabled={busy}
              onClick={() => setConfirm(true)}>Remove…</button>}
          </div>
        )}
      </form>
    </dialog>
  );
}
