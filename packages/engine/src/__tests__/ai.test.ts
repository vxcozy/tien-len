import { describe, expect, it } from 'vitest';
import { SimpleAI } from '../ai';
import { detectCombination } from '../combination';
import { createDeck } from '../deck';
import { canBeat } from '../validator';

const deck = new Map(createDeck().map(card => [card.id, card]));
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
