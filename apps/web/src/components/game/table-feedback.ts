import type { ClientGameState, Combination, CombinationType, TurnHistoryEntry } from '@tienlen/shared';
import type { SoundName } from '../../lib/sounds';
import { matchPoint } from '../../lib/date-night';

export const DEAL_STEP = 28;
export const LANDING = 185;
export const CARD_STEP = 12;

const impacts: Partial<Record<CombinationType, SoundName>> = {
  quad: 'bomb',
  threePairBomb: 'three-pair-bomb',
  fourPairBomb: 'four-pair-bomb',
};

export function lastLanding(play: Combination): number {
  return LANDING + (play.cards.length - 1) * CARD_STEP;
}

export function standingsDelay(play: Combination | null): number {
  if (!play) return 0;
  // Give the last spark time to fade before replacing the table.
  const longRun = play.type === 'sequence' && play.cards.length >= 5;
  const tail = impacts[play.type] ? 380 : longRun ? 430 : 250;
  return lastLanding(play) + tail;
}

export type TableFeedback = {
  motion?: 'deal' | 'play';
  play?: TurnHistoryEntry;
  impactAt?: number;
  localLanding?: { delay: number; pulse: 'play' | 'bomb' };
  sounds: { name: SoundName; delay: number }[];
};

// The server sends a sliding window of 20 turns. Counting entries misses
// late-game plays, and comparing object identity would replay socket snapshots.
export function tableFeedback(previous: ClientGameState | null, state: ClientGameState): TableFeedback {
  const sounds: TableFeedback['sounds'] = [];
  const turn = state.turnHistory.at(-1);
  const last = previous?.turnHistory.at(-1);
  const myTurn = state.phase === 'playing' && state.players[state.currentPlayerIndex]?.id === state.myPlayerId;

  if (!previous || previous.phase === 'gameEnd') {
    if (turn || state.phase !== 'playing') return { sounds };
    if (state.dateNight && matchPoint(state.dateNight)) sounds.push({ name: 'match-point', delay: 0 });
    for (let i = 0; i < state.myHand.length; i += 3) {
      sounds.push({ name: 'card-deal', delay: i * DEAL_STEP });
    }
    if (myTurn) sounds.push({ name: 'your-turn', delay: state.myHand.length * DEAL_STEP + 180 });
    return { motion: 'deal', sounds };
  }

  const changed = turn && (!last || turn.timestamp !== last.timestamp || turn.playerId !== last.playerId ||
    turn.action !== last.action || turn.combination?.highCard.id !== last.combination?.highCard.id);
  const played = changed && turn.action === 'play' && turn.combination;
  let delay = 0;
  if (played) {
    delay = lastLanding(played);
    const name = impacts[played.type] ?? 'card-play';
    sounds.push({ name: 'card-deal', delay: 0 }, { name, delay });
  } else if (changed && turn.action === 'pass') {
    sounds.push({ name: 'pass', delay: 0 });
  }

  if (!state.dateNight?.interrupted && state.finishOrder[0] === state.myPlayerId && !previous.finishOrder.length) {
    sounds.push({ name: 'win', delay: delay + 100 });
  } else if (myTurn && previous.players[previous.currentPlayerIndex]?.id !== state.myPlayerId) {
    sounds.push({ name: 'your-turn', delay: delay + 100 });
  }
  if (!played) return { sounds };
  const bomb = !!impacts[played.type];
  return {
    motion: 'play', play: turn, sounds,
    impactAt: bomb ? delay : undefined,
    localLanding: turn.playerId === state.myPlayerId ? { delay, pulse: bomb ? 'bomb' : 'play' } : undefined,
  };
}
