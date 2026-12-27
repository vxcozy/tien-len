import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { PracticeTable } from '../src/components/game/practice-table';
import { lessons } from '../src/lib/practice';
import { canPlayCards } from '../src/stores/hand';

test('the practice table has six accessible hands, a lead and no forced opening selection', () => {
  const html = renderToStaticMarkup(<PracticeTable />);
  assert.equal(html.match(/aria-label="Hand [1-6],/g)?.length, 6);
  assert.equal(html.match(/aria-current="step"/g)?.length, 1);
  assert.match(html, /aria-label="Game sounds"/);
  assert.match(html, /Your lead/);
  assert.match(html, /aria-label="3 of spades" aria-pressed="false"/);
  assert.doesNotMatch(html, /aria-pressed="true"|role="timer"|\bXP\b/);
});

test('every practice selection follows the real game rules and only the blocked hand needs a pass', () => {
  // Check every subset so a stray high card cannot bypass the intended lesson.
  const answers = [
    ['3s', '3s 3h'],
    ['8h'],
    ['8c 8d'],
    ['Qd Ks Ah'],
    [],
    ['5s 5d 6c 6h 7s 7h'],
  ];
  assert.equal(lessons.length, answers.length);
  lessons.forEach((hand, i) => {
    const ids = hand.myHand.map(card => card.id);
    const all = [...ids, ...(hand.currentCombination?.cards.map(card => card.id) ?? [])];
    assert.equal(new Set(all).size, all.length);
    assert.equal(hand.isFirstTurnOfGame, i === 0);
    assert.equal(hand.currentCombination === null, i === 0);
    const legal: string[] = [];
    for (let mask = 0; mask < 2 ** ids.length; mask++) {
      const selection = ids.filter((_, index) => mask & (1 << index));
      if (canPlayCards(hand, new Set(selection))) legal.push(selection.join(' '));
    }
    assert.deepEqual(legal, answers[i], hand.title);
    if (hand.hint) assert.ok(canPlayCards(hand, new Set(hand.hint)), hand.title);
    else assert.equal(legal.length, 0, hand.title);
  });
});
