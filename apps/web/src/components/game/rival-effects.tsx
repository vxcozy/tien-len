'use client';

import { useLayoutEffect, useRef } from 'react';
import type { ClientGameState } from '@tienlen/shared';
import { lastLanding, standingsDelay } from './table-feedback';

type Cue = { kind: 'bomb' | 'last-card' | 'victory'; delay: number; duration: number };

// Solo hands only shrink within a deal. Preserve the newer snapshot on rollback
// so returning to it cannot replay a landing, even after history rolls over.
export function rivalEffects(previous: ClientGameState | null, state: ClientGameState) {
  const cues: Cue[] = [];
  const next = { snapshot: state, cues };
  if (!previous || previous.matchId !== state.matchId || previous.myPlayerId !== state.myPlayerId) return next;
  if (previous.phase === 'gameEnd' && state.matchId) return { snapshot: previous, cues };
  if (previous.phase !== 'playing') return next;

  if (state.players.some((player, i) => player.handSize > previous.players[i]?.handSize)) {
    return { snapshot: previous, cues };
  }
  const turn = state.turnHistory.at(-1);
  if (turn?.action !== 'play' || !turn.combination) return next;
  const play = turn.combination;
  const actor = state.players.findIndex(player => player.id === turn.playerId);
  const player = state.players[actor];
  if (!player || previous.players[actor]?.handSize - player.handSize !== play.cards.length) return next;

  const delay = lastLanding(play);
  const bomb = play.type === 'quad' || play.type === 'threePairBomb' || play.type === 'fourPairBomb';
  if (bomb) cues.push({ kind: 'bomb', delay, duration: 360 });
  if (player.id === state.myPlayerId && player.handSize === 0 &&
      !previous.finishOrder.length && state.finishOrder[0] === player.id) {
    // The standings replace the whole match shortly after a two-seat win.
    const duration = state.phase === 'gameEnd' ? standingsDelay(play) - delay : 1060;
    cues.push({ kind: 'victory', delay, duration });
  } else if (state.phase === 'playing' && player.isActive && player.handSize === 1) {
    cues.push({ kind: 'last-card', delay: delay + (bomb ? 220 : 0), duration: 640 });
  }
  return next;
}

// A floating paper lotus, with the candle reflected in the water below.
function LotusLight() {
  return (
    <svg viewBox="0 0 96 88" focusable="false">
      <path fill="#ffbc51" d="M48 3C54 17 65 24 48 35C36 31 37 23 48 3Z" />
      <path fill="#fff5bf" d="M48 17Q57 32 48 35Q40 31 48 17M20 9L22 16L27 18L22 20L20 27L18 20L13 18L18 16ZM77 1L79 8L84 10L79 12L77 19L75 12L70 10L75 8Z" />
      <path fill="#f86543" stroke="#ffcc68" strokeWidth="2"
        d="M48 63Q17 60 4 35L23 39L18 23L40 36L48 31L56 36L78 23L73 39L92 35Q79 60 48 63Z" />
      <path fill="#ffb548" d="M48 62Q25 50 25 31Q38 36 48 47Q58 36 71 31Q71 50 48 62Z" />
      <path fill="#fff5bf" d="M48 62Q33 48 48 30Q63 48 48 62Z" />
      <path fill="#d33443" d="M10 41Q31 43 48 63Q65 43 86 41Q48 84 10 41Z" />
      <path fill="currentColor" d="M3 68H91L42 71ZM25 75H77L55 78ZM34 82H60L46 85Z" />
    </svg>
  );
}

function animateCue(root: HTMLElement, cue: Cue) {
  const { delay, duration } = cue;
  if (cue.kind === 'victory') {
    return Array.from(root.querySelectorAll('svg'), (lotus, i) => {
      const drift = i ? -5 : 5;
      return lotus.animate([
        { opacity: 0, transform: 'translateY(24%)' },
        { opacity: 1, offset: .18 },
        { opacity: 1, offset: .68 },
        { opacity: 0, transform: `translate(${drift}%, -12%)` },
      ], { duration, delay, easing: 'ease-out' });
    });
  }

  // Use the felt's actual ellipse, below every card and seat, at any aspect ratio.
  const felt = root.parentElement?.querySelector('.table-rim .felt-texture');
  if (!felt) return [];
  const light = root.ownerDocument.createElement('span');
  light.className = 'rival-' + cue.kind;
  light.setAttribute('aria-hidden', 'true');
  felt.append(light);
  const bomb = cue.kind === 'bomb';
  const animation = light.animate([
    { opacity: 0 }, { opacity: 1, offset: bomb ? .12 : .45 }, { opacity: 0 },
  ], { delay, duration, easing: bomb ? 'ease-out' : 'ease-in-out' });
  const remove = () => light.remove();
  void animation.finished.then(remove, remove);
  return [animation];
}

export function RivalEffects({ state }: { state: ClientGameState }) {
  const root = useRef<HTMLDivElement>(null);
  const previous = useRef<ClientGameState | null>(null);
  const running = useRef(new Set<Animation>());

  useLayoutEffect(() => {
    const active = running.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    function stop() {
      active.forEach(animation => animation.cancel());
      active.clear();
    }
    document.addEventListener('visibilitychange', stop);
    motion.addEventListener('change', stop);
    return () => {
      document.removeEventListener('visibilitychange', stop);
      motion.removeEventListener('change', stop);
      stop();
    };
  }, [state.matchId]);

  useLayoutEffect(() => {
    const { snapshot, cues } = rivalEffects(previous.current, state);
    previous.current = snapshot;
    const layer = root.current;
    if (!cues.length || !layer?.animate || document.hidden ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const active = running.current;
    for (const cue of cues) {
      for (const animation of animateCue(layer, cue)) {
        active.add(animation);
        const forget = () => active.delete(animation);
        void animation.finished.then(forget, forget);
      }
    }
  }, [state]);

  return (
    <div ref={root} className="rival-effects" aria-hidden="true">
      <LotusLight />
      <LotusLight />
    </div>
  );
}
