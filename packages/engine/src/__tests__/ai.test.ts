import { describe, expect, it, vi } from 'vitest';
import { SimpleAI, TienLenGame, type Difficulty, type Style } from '../index';
import { detectCombination } from '../combination';
import * as deckSource from '../deck';
import { canBeat } from '../validator';

const deck = new Map(deckSource.createDeck().map(card => [card.id, card]));
const cards = (ids: string) => ids.split(' ').map(id => deck.get(id)!);
const table = (ids: string) => detectCombination(cards(ids))!;
const ai = new SimpleAI();

describe('solo decisions', () => {
  it('leads a straight including the mandatory 3♠ and keeps 2 out of runs', () => {
    expect(ai.selectPlay(cards('3s 3h 4h 5d 6s 9h 10d Js Qh Kd Ah 2c'), null, true))
      .toEqual(['3s', '4h', '5d', '6s']);
    expect(ai.selectPlay(cards('Qs Kc Ah 2h'), null, false)).toEqual(['Qs', 'Kc', 'Ah']);
  });

  it('finds a straight across duplicate ranks and chooses the high suit needed to beat the table', () => {
    const onTable = table('4s 5d 6d');
    expect(ai.selectPlay(cards('4c 5s 5h 6c 6h'), onTable, false)).toEqual(['4c', '5s', '6h']);
    expect(ai.selectPlay(cards('4c 5s 5h 6c'), onTable, false)).toBeNull();
  });

  it('protects a pair but can block a rival on their last card', () => {
    const hand = cards('5s 5h 7c Kh');
    const single = table('4d');
    expect(ai.selectPlay(hand, single, false)).toEqual(['7c']);
    expect(ai.selectPlay(hand, single, false, true)).toEqual(['Kh']);
    expect(ai.selectPlay(hand, null, false, true)).toEqual(['5s', '5h']);
  });

  it('varies responses between bold and careful opponents', () => {
    const bold = new SimpleAI('bold');
    const careful = new SimpleAI('careful');
    const hand = cards('7s 7d 7c 7h Kh');
    expect(bold.selectPlay(hand, null, false)).toHaveLength(4);
    expect(careful.selectPlay(hand, null, false)).toEqual(['Kh']);
    expect(bold.selectPlay(cards('5s 9c'), table('3d'), false)).toEqual(['9c']);
    expect(careful.selectPlay(cards('5s 9c'), table('3d'), false)).toEqual(['5s']);
  });

  it('never opens with a pair bomb but uses it to go out against a two', () => {
    const hand = cards('5s 5h 6s 6c 7d 7h');
    const lead = ai.selectPlay(hand, null, false)!;
    expect(lead.length).toBeGreaterThan(0);
    expect(canBeat(table(lead.join(' ')), null)).toBe(true);
    expect(ai.selectPlay(hand, table('2h'), false)).toHaveLength(6);
    expect(ai.selectPlay(hand, table('2d 2h'), false)).toBeNull();
  });
});

describe('solo difficulties', () => {
  const expert = new SimpleAI('balanced', 'expert');
  const levels: Difficulty[] = ['relaxed', 'classic', 'expert'];
  const styles: Style[] = ['bold', 'careful', 'balanced'];

  it('sets up two overlapping straights instead of stranding two singles', () => {
    const hand = cards('3s 4s 5s 5h 6s 6h 7s 8s');
    const moves = levels.map(level => new SimpleAI('balanced', level).selectPlay(hand, null, true));
    expect(moves).toEqual([
      ['3s'],
      ['3s', '4s', '5s', '6s', '7s', '8s'],
      ['3s', '4s', '5s', '6s'],
    ]);
    expect(ai.selectPlay(hand, null, true)).toEqual(moves[1]);
    const remaining = hand.filter(card => !moves[2]!.includes(card.id));
    expect(expert.selectPlay(remaining, null, false)).toEqual(['5h', '6h', '7s', '8s']);
    // Against a last card, keep both plays multi-card and lead the stronger suit.
    expect(expert.selectPlay(hand, null, true, true)).toEqual(['3s', '4s', '5s', '6h']);
  });

  it('spends a two for a finish or last-card defense and otherwise holds it', () => {
    const hand = cards('4s 6h 9c 2s');
    const king = table('Kh');
    expect(ai.selectPlay(hand, king, false)).toEqual(['2s']);
    expect(expert.selectPlay(hand, king, false)).toBeNull();
    expect(expert.selectPlay(hand, king, false, true)).toEqual(['2s']);
    expect(expert.selectPlay(hand, null, false)).toEqual(['4s']);
    expect(expert.selectPlay(cards('4s 4d 2s'), king, false)).toEqual(['2s']);
    expect(expert.selectPlay(cards('2s'), king, false)).toEqual(['2s']);
  });

  it('keeps quads and consecutive pairs available for a cut', () => {
    const quad = cards('7s 7c 7d 7h 4s 4d');
    expect(expert.selectPlay(quad, null, false)).toEqual(['4s', '4d']);
    expect(expert.selectPlay(quad, table('6s'), false)).toBeNull();
    expect(expert.selectPlay(quad, table('2h'), false)).toEqual(['7s', '7c', '7d', '7h']);
    const pairs = cards('5s 5h 6s 6c 7d 7h 9s 9d');
    expect(expert.selectPlay(pairs, null, false)).toEqual(['9s', '9d']);
    expect(expert.selectPlay(pairs, table('2h'), false))
      .toEqual(['5s', '5h', '6s', '6c', '7d', '7h']);
  });

  it.each(levels)('respects style, opening and last-card rules on %s', level => {
    const hand = cards('5s 9h');
    expect(new SimpleAI('bold', level).selectPlay(hand, table('4c'), false)).toEqual(['9h']);
    expect(new SimpleAI('careful', level).selectPlay(hand, table('4c'), false)).toEqual(['5s']);
    for (const style of styles) {
      const bot = new SimpleAI(style, level);
      const lead = bot.selectPlay(cards('3h 3s 4c 4d 5s 5c'), null, true);
      expect(lead).toContain('3s');
      expect(canBeat(table(lead!.join(' ')), null)).toBe(true);
      expect(bot.selectPlay(cards('4s 5c 6d'), null, true)).toBeNull();
      expect(bot.selectPlay(cards('5s 5d Kh'), null, false, true)).toEqual(['5s', '5d']);
      expect(bot.selectPlay(cards('5s 5d Kh'), table('4h'), false, true)).toEqual(['Kh']);
    }
  });

  it.each(levels)('leaves the hand and table unchanged on %s', level => {
    const hand = cards('6h 4c 5s 5h 6c');
    const current = table('4s 5d 6d');
    const before = structuredClone({ hand, current });
    const bot = new SimpleAI('balanced', level);
    expect(bot.selectPlay(hand, current, false)).toEqual(['4c', '5s', '6h']);
    expect({ hand, current }).toEqual(before);
  });

  it('makes the same opening against different hidden hands and finishes both games', () => {
    const own = cards('3s 3c 5s 5d 7s 7c 9s 9h Js Jh Ks As 2d');
    const unseen = [...deck.values()].filter(card => !own.includes(card));
    for (const rest of [unseen, unseen.slice().reverse()]) {
      const game = new TienLenGame(['a', 'b'], new Map(), {
        instantWins: {
          dragon: false, fourTwos: false, sixPairs: false, fiveConsecutivePairs: false,
          threeConsecutiveTriples: false, twoPlusBombs: false,
        },
      });
      const shuffle = vi.spyOn(deckSource, 'shuffle').mockReturnValueOnce([...own, ...rest]);
      try {
        game.start();
      } finally {
        shuffle.mockRestore();
      }
      expect(game.getCurrentPlayerId()).toBe('a');
      // At most one pass per play with two players and 26 cards.
      for (let turn = 0; turn < 52 && game.getPhase() === 'playing'; turn++) {
        const id = game.getCurrentPlayerId();
        const view = game.getStateForPlayer(id);
        const danger = view.players.some(p => p.id !== id && !p.hasPassed && p.handSize === 1);
        const move = expert.selectPlay(view.myHand, view.currentCombination, view.isFirstTurnOfGame, danger);
        if (turn === 0) expect(move).toEqual(['3s', '3c']);
        if (move) game.playCards(id, move);
        else game.pass(id);
      }
      expect(game.getPhase()).toBe('gameEnd');
      expect(game.getFinishOrder()).toHaveLength(2);
    }
  });
});
