'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ClientGameState } from '@tienlen/shared';
import { playSound } from '../../lib/sounds';
import { vibrateCard } from '../../lib/card-vibration';
import { standingsDelay, tableFeedback } from './table-feedback';
import { captureHand, dealCards, playCards } from './table-motion';
import { animatePlayEffects } from './play-effects';

// The engine clears the pile immediately if nobody can respond. Keep the
// accepted cards mounted briefly for their flight, never for a restored snapshot.
function useClosingPlay(state: ClientGameState, connected: boolean) {
  const last = state.turnHistory.at(-1);
  const play = !state.currentCombination && last?.action === 'play' ? last : undefined;
  const card = play?.combination?.highCard.id;
  const [seen, setSeen] = useState({ card, connected, visible: false });
  if (card !== seen.card || connected !== seen.connected) {
    setSeen({ card, connected, visible: !!card && connected && seen.connected });
  }
  const duration = standingsDelay(play?.combination ?? null);
  useEffect(() => {
    if (!seen.visible) return;
    const timer = window.setTimeout(() => setSeen({ ...seen, visible: false }), duration);
    return () => window.clearTimeout(timer);
  }, [seen, duration]);
  return seen.visible ? play : undefined;
}

export function useTableFeedback(state: ClientGameState, connected: boolean) {
  const table = useRef<HTMLElement>(null);
  const previous = useRef<ClientGameState | null>(null);
  const disconnected = useRef(false);
  const closingPlay = useClosingPlay(state, connected);
  const acceptedSounds = useRef(new Set<number>());
  const origins = useRef<ReturnType<typeof captureHand>>(new Map());
  const stop = useRef<(() => void) | null>(null);
  const dealing = useRef(false);

  function interruptDeal() {
    if (dealing.current) stop.current?.();
  }

  function rememberHand() {
    if (table.current) origins.current = captureHand(table.current);
  }

  useLayoutEffect(() => {
    const pending = acceptedSounds.current;
    function stopAll() {
      stop.current?.();
      pending.forEach(timer => window.clearTimeout(timer));
      pending.clear();
    }
    document.addEventListener('visibilitychange', stopAll);
    return () => {
      document.removeEventListener('visibilitychange', stopAll);
      stopAll();
      previous.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = state;
    const skip = !connected || disconnected.current || document.hidden;
    disconnected.current = !connected;
    const pending = acceptedSounds.current;
    if (skip || (before?.phase === 'gameEnd' && state.phase === 'playing')) {
      pending.forEach(timer => window.clearTimeout(timer));
      pending.clear();
    }
    if (skip) {
      stop.current?.();
      origins.current.clear();
      return;
    }

    const feedback = tableFeedback(before, state);
    // An ordinary re-render or a new snapshot of the same turn must not
    // cancel a landing sound already scheduled for the current move.
    if (!feedback.sounds.length) return;
    stop.current?.();
    const root = table.current;
    const animate = root && typeof root.animate === 'function' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let animations: Animation[] = [];
    dealing.current = feedback.motion === 'deal';
    if (animate && feedback.motion === 'deal') animations = dealCards(root);
    if (animate && feedback.play?.combination) {
      animations = playCards(root, feedback.play.playerId, origins.current);
      animations.push(...animatePlayEffects(root, feedback.play.combination));
    }
    origins.current.clear();

    const timers: number[] = [];
    for (const { name, delay } of feedback.sounds) {
      const timer = window.setTimeout(() => {
        pending.delete(timer);
        playSound(name);
        if (feedback.localLanding?.delay === delay) vibrateCard(feedback.localLanding.pulse);
      }, delay);
      // A quick reply can supersede a turn prompt, but the previous
      // player's landing and victory still happened.
      if (name === 'win' || (feedback.play && name !== 'your-turn')) pending.add(timer);
      else timers.push(timer);
    }
    if (animate && feedback.impactAt !== undefined) {
      const pile = root.querySelector('.played-cards');
      timers.push(window.setTimeout(() => pile?.classList.add('impact'), feedback.impactAt));
    }
    function cancel() {
      timers.forEach(id => window.clearTimeout(id));
      animations.forEach(animation => animation.cancel());
      dealing.current = false;
      stop.current = null;
    }
    stop.current = cancel;
  }, [connected, state]);

  return { table, interruptDeal, rememberHand, closingPlay };
}
