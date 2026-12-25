'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { collection } from '../../stores/collection-store';
import { defaultNote, giftLink, giftNote, noteLimit } from '../../lib/gift-link';
import { playGiftChime, unlockSound } from '../../lib/sounds';
import { CardBack } from '../collection/card-back';
import { MoonlitScene } from './moonlit-scene';
import { Fireworks } from './fireworks';
import { Present } from './present';

function clearGiftLink() {
  if (giftNote(window.location.hash) !== null) {
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  }
}

function GiftComposer({ onBack }: { onBack: () => void }) {
  const [draft, setDraft] = useState(defaultNote);
  const [copyResult, setCopyResult] = useState<'copied' | { fallback: string } | null>(null);
  const copyAttempt = useRef(0);

  async function copy() {
    const attempt = ++copyAttempt.current;
    setCopyResult(null);
    const url = giftLink(window.location.origin, draft);
    try {
      await navigator.clipboard.writeText(url);
      if (attempt === copyAttempt.current) setCopyResult('copied');
    } catch {
      if (attempt === copyAttempt.current) setCopyResult({ fallback: url });
    }
  }

  return (
    <div className="gift-compose">
      <Present />
      <h2>Send a little moonlight</h2>
      <label htmlFor="gift-note">Your note</label>
      <textarea id="gift-note" rows={4} maxLength={noteLimit} value={draft}
        onChange={event => {
          setDraft(event.target.value);
          // A pending clipboard request belongs to the previous draft.
          copyAttempt.current++;
          setCopyResult(null);
        }} />
      <p>Anyone with the link can read your note. Nothing is sent until you share it.</p>
      <button type="button" className="btn-primary" disabled={!draft.trim()} onClick={copy}>
        Copy gift link
      </button>
      <div role="status">
        {copyResult === 'copied' ? 'Link copied. Send it to your favorite player.' : copyResult && (
          <label>Copy this link to share your gift
            <input readOnly value={copyResult.fallback} onFocus={e => e.target.select()} />
          </label>
        )}
      </div>
      <button type="button" onClick={onBack}>Back to the harbor</button>
    </div>
  );
}

export function GiftReveal({ note, saved, equipped, busy, onEquip, onWrite }: {
  note: string | null; saved: boolean; equipped: boolean; busy: boolean;
  onEquip: (play: boolean) => void; onWrite: () => void;
}) {
  const [burst, setBurst] = useState(0);
  return (
    <div className="gift-reveal">
      <div className="gift-scene">
        <MoonlitScene />
        <Fireworks key={burst} />
        <button type="button" aria-label="Light heart fireworks" onClick={() => {
          void playGiftChime();
          setBurst(value => value + 1);
        }}>
          <span>Light the sky</span>
        </button>
      </div>
      <div className="gift-letter">
        <h2>{note ? 'To my favorite player' : 'Moonlit Harbor'}</h2>
        <p dir="auto">{note ?? 'Two seats, a full moon, and time for one more hand.'}</p>
        <div className="gift-set">
          <span className="gift-card"><CardBack back="moonlit" /></span>
          <div>
            <strong>{equipped ? 'Equipped' : saved ? 'Yours to keep' : 'Unlocked for this visit'}</strong>
            <span>Moonlit Harbor table<br />Twin Moons card back</span>
          </div>
        </div>
        {!saved && <p role="status">Storage unavailable. Your gift is active in this tab only.</p>}
        <button type="button" disabled={busy} className="btn-primary" onClick={() => onEquip(true)}>
          {equipped ? 'Play Solo' : 'Equip & play Solo'}
        </button>
        {!busy && <Link href="/together" className="moon-link mt-3">
          <span aria-hidden="true">♥</span> Table for Two
        </Link>}
        <div className="gift-actions">
          <button type="button" disabled={busy} onClick={() => onEquip(false)}>
            {equipped ? 'Done' : 'Equip only'}
          </button>
          <button type="button" disabled={busy} onClick={onWrite}>Write a note</button>
        </div>
      </div>
    </div>
  );
}

export function HarborGift({ equipped, opened, saved, onPlay }: {
  equipped: boolean; opened: boolean; saved: boolean; onPlay: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [page, setPage] = useState<'sealed' | 'reveal' | 'write' | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    function receive() {
      const message = giftNote(window.location.hash);
      if (message === null) return;
      setNote(message);
      setPage('sealed');
    }
    const frame = requestAnimationFrame(receive);
    window.addEventListener('hashchange', receive);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', receive);
    };
  }, []);

  useEffect(() => {
    const modal = dialog.current;
    if (!page || !modal) return;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
    modal.querySelector<HTMLElement>('textarea, .gift-open, .gift-scene button')?.focus({ preventScroll: true });
  }, [page]);

  function reveal() {
    void playGiftChime();
    setPage('reveal');
    void collection.openGift();
  }

  async function applyGift(play: boolean) {
    if (busy) return;
    unlockSound();
    setBusy(true);
    try {
      if (!equipped) await collection.equipGift();
      if (!dialog.current?.open) return;
      clearGiftLink();
      dialog.current.close();
      if (play) onPlay();
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className="harbor-present" data-opened={opened}
        aria-label={opened ? 'Revisit Moonlit Harbor' : 'Open your gift'} aria-haspopup="dialog"
        onClick={reveal}>
        <Present />
        {!opened && <span>For you</span>}
      </button>
      <dialog ref={dialog} className="gift-dialog" aria-label="Moonlit Harbor gift"
        onClose={() => {
          setPage(null);
          setNote(null);
          clearGiftLink();
        }}>
        <button type="button" className="gift-close" aria-label="Close gift"
          onClick={() => dialog.current?.close()}>×</button>
        {page === 'sealed' && (
          <div className="gift-sealed">
            <h2>For you</h2>
            <button className="gift-open" type="button" onClick={reveal}>
              <Present /><span className="btn-primary">Open your gift</span>
            </button>
          </div>
        )}
        {page === 'reveal' && (
          <GiftReveal note={note} equipped={equipped} saved={saved} busy={busy}
            onEquip={applyGift} onWrite={() => setPage('write')} />
        )}
        {page === 'write' && <GiftComposer onBack={() => setPage('reveal')} />}
      </dialog>
    </>
  );
}
