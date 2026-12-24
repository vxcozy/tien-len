import type { Card, Combination, Rank } from '@tienlen/shared';
import { SEQUENCE_RANKS } from '@tienlen/shared';
import { cardValue, sortHand } from './card-utils';
import { detectCombination } from './combination';
import { canBeat, isValidFirstPlay } from './validator';

type Style = 'balanced' | 'bold' | 'careful';

/** Generate one candidate per possible high card for each shape.
 * Only the highest suit breaks ties, so lower ranks can use their cheapest cards.
 */
function* candidates(groups: Map<Rank, Card[]>): Generator<Card[]> {
  for (const group of groups.values()) {
    for (let size = 1; size <= group.length; size++) {
      const low = group.slice(0, size - 1);
      for (const high of group.slice(size - 1)) yield [...low, high];
    }
  }

  // Walk distinct ranks so duplicates in the middle never hide a run.
  for (const copies of [1, 2]) {
    for (let start = 0; start < SEQUENCE_RANKS.length; start++) {
      const run: Card[] = [];
      for (let end = start; end < SEQUENCE_RANKS.length; end++) {
        const group = groups.get(SEQUENCE_RANKS[end]);
        if (!group || group.length < copies) break;
        const length = end - start + 1;
        if (length >= 3) {
          const low = group.slice(0, copies - 1);
          for (const high of group.slice(copies - 1)) yield [...run, ...low, high];
        }
        if (copies === 2 && length === 4) break;
        run.push(...group.slice(0, copies));
      }
    }
  }
}

export class SimpleAI {
  constructor(private readonly style: Style = 'balanced') {}

  selectPlay(
    hand: Card[],
    currentCombo: Combination | null,
    isFirstPlay: boolean,
    opponentOnLastCard = false,
  ): string[] | null {
    const groups = new Map<Rank, Card[]>();
    for (const card of sortHand(hand)) {
      const group = groups.get(card.rank);
      if (group) group.push(card);
      else groups.set(card.rank, [card]);
    }

    const options: Combination[] = [];
    for (const cards of candidates(groups)) {
      if (!isValidFirstPlay(cards, isFirstPlay)) continue;
      const combo = detectCombination(cards);
      if (!combo || !canBeat(combo, currentCombo)) continue;
      if (cards.length === hand.length) return cards.map(c => c.id);
      options.push(combo);
    }

    // Keep a pair or triple intact when a loose single can do the job.
    function splitsSet(combo: Combination) {
      return combo.type === 'single' && groups.get(combo.highCard.rank)!.length > 1;
    }

    options.sort((a, b) => {
      const strength = cardValue(a.highCard) - cardValue(b.highCard);
      const size = b.cards.length - a.cards.length;
      // Lead a group if possible. Otherwise make the last single hard to beat.
      if (opponentOnLastCard) return size || -strength;
      if (this.style === 'bold') return size || (currentCombo ? -strength : strength);
      if (this.style === 'careful' && !currentCombo) {
        // Keep a four-of-a-kind in reserve to cut a two.
        const inQuad = (combo: Combination) =>
          combo.cards.some(card => groups.get(card.rank)?.length === 4);
        const reserve = Number(inQuad(a)) - Number(inQuad(b));
        if (reserve) return reserve;
      }
      return size || Number(splitsSet(a)) - Number(splitsSet(b)) || strength;
    });
    return options[0]?.cards.map(card => card.id) ?? null;
  }
}
