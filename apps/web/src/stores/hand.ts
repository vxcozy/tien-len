import { isValidFirstPlay, isValidPlay, sortHand } from '@tienlen/engine';
import type { ClientGameState } from '@tienlen/shared';

// A swipe is one edit. Ignore the entire gesture if the hand changed underneath it.
export function toggleCards(hand: Pick<ClientGameState, 'myHand'>, selected: Set<string>, ids: string[]) {
  if (!ids.length || !ids.every(id => hand.myHand.some(card => card.id === id))) return selected;
  const next = new Set(selected);
  for (const id of ids) {
    if (selected.has(id)) next.delete(id);
    else next.add(id);
  }
  return next;
}

export function canPlayCards(state: Pick<ClientGameState, 'myHand' | 'currentCombination' | 'isFirstTurnOfGame'>, ids: Set<string>): boolean {
  const cards = state.myHand.filter(card => ids.has(card.id));
  if (!cards.length || cards.length !== ids.size) return false;
  if (!isValidFirstPlay(cards, state.isFirstTurnOfGame)) return false;
  return isValidPlay(cards, state.currentCombination).valid;
}

export function orderHand(state: ClientGameState, descending: boolean): ClientGameState {
  const myHand = sortHand(state.myHand);
  return { ...state, myHand: descending ? myHand.reverse() : myHand };
}
