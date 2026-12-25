import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup as render } from 'react-dom/server';
import { TienLenGame } from '@tienlen/engine';
import { DEFAULT_GAME_SETTINGS } from '@tienlen/shared';
import { GoalBadge, HandGoals } from '../src/components/collection/challenge-progress';
import { Standings } from '../src/components/game/standings';
import { creditMatch, newCollection } from '../src/lib/collection';
import { dailyGoals } from '../src/lib/challenges';

test('a local day has three distinct goals, with the same rotation through daylight saving', () => {
  const ids = (date: string) => dailyGoals(newCollection(date)).map(goal => goal.id);
  assert.deepEqual(ids(''), []);
  assert.deepEqual(ids('2026-12-9'), ['cards', 'pairs', 'wins']);
  assert.deepEqual(ids('2026-12-10'), ['red', 'twos', 'topTwo']);
  assert.deepEqual(ids('2026-12-11'), ['black', 'straights', 'empty']);
  const rotations = new Set<string>();
  for (let day = 1; day <= 36; day++) {
    const goals = ids(day <= 31 ? '2026-3-' + day : '2026-4-' + (day - 31));
    assert.equal(new Set(goals).size, 3);
    rotations.add(goals.join(','));
  }
  assert.equal(rotations.size, 36);
});

test('only accepted plays count, even after the first straight scrolls out of the public log', t => {
  // Keep the deck ordered so the first seat gets all spades.
  t.mock.method(Math, 'random', () => 0.99999);
  const game = new TienLenGame(['a', 'b'], new Map([['a', 'A'], ['b', 'B']]), {
    ...DEFAULT_GAME_SETTINGS,
    instantWins: { dragon: false, fourTwos: false, sixPairs: false, fiveConsecutivePairs: false,
      threeConsecutiveTriples: false, twoPlusBombs: false },
  });
  game.start();
  const mine = () => game.getStateForPlayer('a');
  const ids = mine().myHand.map(card => card.id);
  assert.throws(() => game.playCards('a', [ids[1]]), /3 of Spades/);
  assert.equal(mine().myPlayStats?.cards, 0);
  game.playCards('a', ids.slice(0, 3));
  const fresh = newCollection('2026-12-11');
  assert.equal(creditMatch(fresh, mine()), fresh);
  const pending = render(<HandGoals game={mine()} profile={fresh} />);
  assert.match(pending, /Play a straight.*<strong>\+1<\/strong>/);
  assert.match(pending, /Play 4 black cards.*<strong>\+3<\/strong>/);
  for (const id of ids.slice(3)) {
    game.pass('b');
    game.playCards('a', [id]);
  }
  const result = mine();
  assert.equal(result.turnHistory.length, 20);
  assert.ok(result.turnHistory.every(turn => turn.combination?.type !== 'sequence'));
  assert.deepEqual(result.myPlayStats, { cards: 13, red: 0, black: 13, twos: 1, pairs: 0, groups: 1, straights: 1 });
  const other = game.getStateForPlayer('b');
  assert.deepEqual(other.myPlayStats, { cards: 0, red: 0, black: 0, twos: 0, pairs: 0, groups: 0, straights: 0 });
  assert.equal(creditMatch(fresh, other).lanterns, 0);

  const profile = creditMatch(fresh, result);
  assert.equal(profile.lanterns, 2);
  assert.deepEqual(profile.progress, { black: 4, straights: 1, empty: 1 });
  assert.equal(creditMatch(profile, result), profile);
  assert.match(render(<GoalBadge profile={profile} />), />2\/3</);
  const results = (code?: string) => render(<Standings state={result} connected alert={null}
    onExit={() => {}} profile={profile} code={code} />);
  assert.match(results(), /\+2 lanterns/);
  assert.match(results(), /2\/4 toward River Koi/);
  assert.match(results(), /Unlocked Lotus Light/);
  assert.match(results(), /href="\/collection\?category=back"/);
  assert.doesNotMatch(results('ABC123'), /href="\/collection/);
});
