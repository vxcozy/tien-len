import type { Card, Combination, Rank } from '@tienlen/shared';
import { MIN_SEQUENCE_LENGTH, RANK_ORDER, RANKS, SEQUENCE_RANKS } from '@tienlen/shared';
import { cardValue, sortHand } from './card-utils';
import { detectCombination } from './combination';
import { canBeat, isValidFirstPlay } from './validator';

export type Style = 'balanced' | 'bold' | 'careful';
export type Difficulty = 'relaxed' | 'classic' | 'expert';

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

// Count free leads needed to empty the hand. Suits only matter for the actual
// play. In any partition the lowest rank is in a set or starts a straight.
function minimumLeads(counts: number[], memo: Map<string, number>): number {
  const start = counts.findIndex(n => n > 0);
  if (start < 0) return 0;
  const key = counts.join('');
  const cached = memo.get(key);
  if (cached !== undefined) return cached;

  // A whole rank (including a quad) can lead. If some copies belong in
  // straights, take those straights first. Pair bombs cannot lead.
  const rest = counts.slice();
  rest[start] = 0;
  let best = 1 + minimumLeads(rest, memo);
  const run = counts.slice();
  for (let i = start; i < SEQUENCE_RANKS.length && run[i] > 0; i++) {
    run[i]--;
    if (i - start + 1 >= MIN_SEQUENCE_LENGTH) {
      best = Math.min(best, 1 + minimumLeads(run, memo));
    }
  }
  memo.set(key, best);
  return best;
}

// Each three-pair window is a possible cut, even when windows overlap.
function bombOptions(counts: number[]): number {
  let bombs = counts.filter(n => n === 4).length;
  for (let i = 2; i < SEQUENCE_RANKS.length; i++) {
    if (counts[i - 2] >= 2 && counts[i - 1] >= 2 && counts[i] >= 2) bombs++;
  }
  return bombs;
}

// Options arrive in style order, which breaks ties between equivalent plans.
function expertPlay(
  options: Combination[],
  groups: Map<Rank, Card[]>,
  style: Style,
  canPass: boolean,
): Combination | null {
  const counts = RANKS.map(rank => groups.get(rank)?.length ?? 0);
  const bombs = bombOptions(counts);
  const memo = new Map<string, number>();
  let best: Combination | null = null;
  let fewest = Infinity;
  let reserved = -1;
  for (const option of options) {
    const rest = counts.slice();
    for (const card of option.cards) rest[RANK_ORDER[card.rank]]--;
    const leads = minimumLeads(rest, memo);
    const left = bombOptions(rest);

    // Passing locks us out for this trick. Save a costly reply only when
    // we cannot set up a finish, and still take a chance to cut a two.
    if (canPass && leads > 1) {
      const rank = option.highCard.rank;
      if (left < bombs || leads > minimumLeads(counts, memo)) continue;
      if (rank === '2' && style !== 'bold') continue;
      if (rank === 'A' && style === 'careful' && option.type === 'single') continue;
    }
    if (leads < fewest || (leads === fewest && left > reserved)) {
      best = option;
      fewest = leads;
      reserved = left;
    }
  }
  return best;
}

export class SimpleAI {
  constructor(
    private readonly style: Style = 'balanced',
    private readonly difficulty: Difficulty = 'classic',
  ) {}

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
      if (this.difficulty === 'relaxed') {
        if (this.style === 'bold' && currentCombo) return -size || -strength;
        if (this.style === 'careful') {
          const split = Number(splitsSet(a)) - Number(splitsSet(b));
          if (split) return split;
        }
        return -size || strength;
      }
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
    // At most 2^13 rank-count states per decision. Larger custom hands
    // use the direct ordering above.
    if (this.difficulty === 'expert' && hand.length <= 13) {
      // Block a last card with a group if possible, else the strongest single.
      const choices = opponentOnLastCard ? options.filter(c => c.cards.length > 1) : options;
      if (choices.length) {
        const canPass = !opponentOnLastCard && currentCombo !== null && currentCombo.highCard.rank !== '2';
        return expertPlay(choices, groups, this.style, canPass)?.cards.map(c => c.id) ?? null;
      }
    }
    return options[0]?.cards.map(card => card.id) ?? null;
  }
}
