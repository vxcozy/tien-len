import { isValidFirstPlay, isValidPlay, sortHand } from '@tienlen/engine';
import type { ClientGameState } from '@tienlen/shared';

export function canPlayCards(state: ClientGameState, ids: Set<string>): boolean {
  const cards = state.myHand.filter(card => ids.has(card.id));
  if (!cards.length || cards.length !== ids.size) return false;
  if (!isValidFirstPlay(cards, state.isFirstTurnOfGame)) return false;
  return isValidPlay(cards, state.currentCombination).valid;
}

export function orderHand(state: ClientGameState, descending: boolean): ClientGameState {
  const myHand = sortHand(state.myHand);
  return { ...state, myHand: descending ? myHand.reverse() : myHand };
}
