'use client';

import { useId, useSyncExternalStore, type ReactNode } from 'react';
import type { ClientGameState } from '@tienlen/shared';
import { unlockSound } from '../../lib/sounds';
import { Harbor } from '../harbor';
import { Avatar } from './avatar';
import { Confetti } from './confetti';

interface StandingsProps {
  state: ClientGameState;
  code?: string;
  connected: boolean;
  alert: ReactNode;
  onReplay?: () => void;
  onExit: () => void;
}

const motionQuery = '(prefers-reduced-motion: no-preference)';

function watchMotion(update: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener('change', update);
  return () => media.removeEventListener('change', update);
}

function VictoryConfetti() {
  // Random confetti belongs on the client, after the static markup hydrates.
  const animate = useSyncExternalStore(watchMotion, () => window.matchMedia(motionQuery).matches, () => false);
  return animate ? <Confetti active count={32} /> : null;
}

function WinnerCrest({ name }: { name: string }) {
  const silk = useId();
  return (
    <div className="standings-crest" aria-hidden="true">
      <svg viewBox="0 0 320 128" fill="none">
        <defs>
          <radialGradient id={silk} cy="75%" r="78%">
            <stop stopColor="#fff2a2" />
            <stop offset=".46" stopColor="#ffab38" />
            <stop offset="1" stopColor="#e63442" />
          </radialGradient>
        </defs>
        {[false, true].map(right => (
          <g key={String(right)} transform={right ? 'translate(320 0) scale(-1 1)' : undefined}>
            <g className="standings-light">
              <path d="M35 39Q53 32 71 39L67 68Q53 75 39 68Z" fill={`url(#${silk})`} stroke="#ffb858" />
              <path d="M46 37L48 70M60 37L58 70M36 45Q53 40 70 45" stroke="#ffda78" opacity=".7" />
              <ellipse cx="53" cy="69" rx="13" ry="3" fill="#993044" stroke="#ffd063" />
              <path d="M48 69Q53 65 52 57Q62 69 54 70Z" fill="#fff8b6" />
            </g>
            <path fill="#fff2b7" d="M95 19q1 9 7 10-6 1-7 10-1-9-7-10 6-1 7-10ZM57 88l3 6-3 6-3-6ZM117 9l2 4-2 4-2-4Z" />
            <path d="M144 117Q94 109 89 58" stroke="#ffc955" strokeWidth="3" />
            <path fill="#ffe182" d="M93 78Q77 68 87 47Q99 57 93 78ZM100 93Q77 89 74 70Q95 75 100 93ZM114 106Q93 113 79 94Q101 91 114 106ZM134 116Q117 129 99 115Q116 107 134 116Z" />
            <path fill="#ffb53b" d="M96 85Q94 68 110 60Q111 77 96 85ZM106 101Q99 85 113 75Q117 89 106 101ZM122 113Q107 104 117 89Q128 100 122 113Z" />
          </g>
        ))}
        <circle cx="160" cy="75" r="43" fill="#923346" stroke="#ffba36" strokeWidth="5" />
        <circle cx="160" cy="75" r="44" stroke="#fff5ad" strokeWidth="2" />
        <g fill="#ffd45e" stroke="#a74622" strokeWidth="2" strokeLinejoin="round">
          <path d="M139 35L132 11L149 21L160 4L171 21L188 11L181 35Q160 29 139 35Z" />
          <path d="M139 35Q160 29 181 35" stroke="#fff1a4" strokeWidth="4" />
          <path d="M160 14L165 21L160 28L155 21Z" fill="#e03446" />
        </g>
      </svg>
      <Avatar name={name} size="lg" mood="happy" />
    </div>
  );
}

export function Standings({ state, code, connected, alert, onReplay, onExit }: StandingsProps) {
  const places = state.finishOrder.map(id => ({
    id,
    name: state.players.find(player => player.id === id)?.name ?? 'Player',
  }));
  const winner = places[0];
  const won = winner?.id === state.myPlayerId;

  return (
    <main className="standings">
      <Harbor showBoats />
      {won && <VictoryConfetti />}
      <div className="standings-content">
        <header>
          {winner && <WinnerCrest name={winner.name} />}
          <h1 className="font-brush">{won ? 'You Won!' : 'Game Over'}</h1>
          {winner && (
            <p className="standings-winner">
              <span>Winner</span>
              <bdi title={winner.name}>{winner.name}</bdi>
            </p>
          )}
        </header>
        <ol aria-label="Final standings" className="standings-list">
          {places.map(({ id, name }, index) => (
            <li key={id}>
              <span className="standings-rank">#{index + 1}</span>
              <Avatar name={name} size="sm" mood={index === 0 ? 'happy' : undefined} />
              <bdi>{name}</bdi>
              {id === state.myPlayerId && name !== 'You' && <span className="standings-me">(you)</span>}
            </li>
          ))}
        </ol>
        {alert}
        {onReplay ? (
          <button type="button" className="btn-primary" disabled={!connected}
            onClick={() => { unlockSound(); onReplay(); }}>
            Play Again
          </button>
        ) : (
          <p role="status">Waiting for the host to start a rematch.</p>
        )}
        <button type="button" className="standings-exit" onClick={onExit}>
          {code ? 'Leave Room' : 'Back to home'}
        </button>
      </div>
    </main>
  );
}
