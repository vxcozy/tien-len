'use client';

import Link from 'next/link';
import { useState } from 'react';
import { albumLimit, recap, type Keepsake } from '../../lib/keepsakes';
import { Harbor } from '../harbor';
import { MoonlitScene } from '../gift/moonlit-scene';
import { playedOn } from './keepsake-card';
import { KeepsakeDialog } from './keepsake-dialog';

function Envelope() {
  return (
    <svg viewBox="0 0 74 58" width="64" aria-hidden="true">
      <g transform="rotate(-6 37 29)" strokeLinejoin="round">
        <rect x="5" y="8" width="64" height="43" rx="5" fill="#ffa560" stroke="#ffcf81" />
        <path d="M6 48L37 23 68 48Q68 51 64 51H10Q6 51 6 48" fill="#ffd694" stroke="#ffbd69"/>
        <path d="M6 11Q6 8 10 8H64Q68 8 68 11L40 32Q37 34 34 32Z" fill="#fff3c5" stroke="#ffbe62"/>
        <circle cx="37" cy="31" r="11" fill="#9c2341" stroke="#f5b244" strokeWidth="2"/>
        <path fill="#ffac92" d="M37 37Q26 30 32 27Q35 26 37 29Q40 25 43 28Q46 31 37 37"/>
      </g>
    </svg>
  );
}

export function KeepsakeAlbum({ cards, saved, loaded }: { cards: Keepsake[]; saved: boolean; loaded: boolean }) {
  const [selected, setSelected] = useState<string | null>(null);
  const open = cards.find(card => card.matchId === selected);
  return (
    <main className="album">
      <Harbor showBoats />
      <div className="album-book">
        <header className="menu-heading">
          <Link href="/collection" replace aria-label="Back to Collection">‹</Link>
          <h1>Keepsakes</h1>
        </header>
        {!loaded ? <p role="status">Opening your album…</p> : (
          <>
            {cards.length === 0 ? (
              <div className="album-empty">
                <MoonlitScene />
                <h2>Two seats under the moon</h2>
                <p>Finish a Table for Two hand or a Date Night series. Tap <strong>Make a keepsake</strong> on the results screen to save your first postcard.</p>
              </div>
            ) : (
              <ol aria-label="Saved postcards">
                {cards.map(card => {
                  const { score, title } = recap(card);
                  return (
                    <li key={card.matchId}>
                      <button type="button" aria-haspopup="dialog" onClick={() => setSelected(card.matchId)}>
                        <Envelope />
                        <span>
                          <small>{playedOn(card)} · {score}</small>
                          <strong>{title}</strong>
                          <span><bdi>{card.winner}</bdi> &amp; <bdi>{card.partner}</bdi></span>
                          {card.caption && <em dir="auto">{card.caption}</em>}
                        </span>
                        <span aria-hidden="true">›</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
            <p className="album-note">{cards.length}/{albumLimit} · {saved ? 'Stored in this browser only' : 'This tab only'}</p>
            <Link href="/together" className="btn-primary">Start Table for Two</Link>
          </>
        )}
        {open && <KeepsakeDialog key={open.matchId} source={open} inAlbum onClose={() => setSelected(null)} />}
      </div>
    </main>
  );
}
