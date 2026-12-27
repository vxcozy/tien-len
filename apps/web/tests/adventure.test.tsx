import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { AdventureMap } from '../src/components/game/adventure-map';
import { GameScreen } from '../src/components/game/game-screen';
import { Standings } from '../src/components/game/standings';
import { adventureRoute, routeBonus, savedPlaces, type AdventureStop } from '../src/lib/adventure';
import { creditMatch, newCollection, type Collection } from '../src/lib/collection';
import { createCollectionStore } from '../src/stores/collection-store';
import { useGameStore } from '../src/stores/game-store';

const today = '2026-12-27';
const route = adventureRoute(today);
const state = useGameStore.getState;

function play(stop: AdventureStop, t: test.TestContext) {
  state().startAdventure(stop);
  for (let turn = 0; turn < 240 && state().clientState!.phase === 'playing'; turn++) {
    if (state().isMyTurn()) {
      if (state().selectHint()) state().playSelected();
      else state().pass();
    } else t.mock.timers.tick(1500);
  }
  const result = state().clientState!;
  assert.equal(result.phase, 'gameEnd');
  assert.equal(result.finishOrder.length, stop.rivals.length + 1);
  return result;
}

function map(profile: Collection) {
  return renderToStaticMarkup(<AdventureMap profile={profile} saved onEnter={() => {}} />);
}

test('the route rotates at local midnight and keeps its seats and deal across retries', t => {
  t.after(() => state().exitSinglePlayer());
  assert.deepEqual(adventureRoute(''), []);
  assert.deepEqual(adventureRoute(today), route);
  const tomorrow = adventureRoute('2026-12-28');
  assert.deepEqual(route.map(s => s.difficulty), ['relaxed', 'classic', 'expert']);
  assert.equal(new Set(route.map(s => s.theme)).size, 3);
  assert.equal(route[2].theme, 'moonlit');
  for (const stop of route) {
    assert.notEqual(stop.seed, tomorrow[stop.index].seed);
    assert.equal(new Set(stop.rivals).size, stop.index + 1);
    state().startAdventure(stop);
    const initial = state().clientState!;
    const hands = state().game!.getFullState().hands;
    const html = renderToStaticMarkup(<GameScreen state={initial} actions={state()} onExit={() => {}}
      solo={{ series: state().series, difficulty: stop.difficulty, adventure: stop, nextStop() {} }} />);
    assert.ok(html.includes(`data-theme="${stop.theme}"`));
    assert.ok(html.includes(`data-back="${stop.back}"`));
    assert.match(html, /Back to route/);
    assert.doesNotMatch(html, /Leaving the table ends the series/);
    state().exitSinglePlayer();
    state().startAdventure(stop);
    assert.deepEqual(state().game!.getFullState().hands, hands);
    assert.notEqual(state().clientState!.matchId, initial.matchId);
    assert.equal(state().difficulty, 'classic');
  }
  state().exitSinglePlayer();
  assert.equal(state().adventure, undefined);
});

test('finishing each stop unlocks the next and pays the voyage bonus once', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.after(() => state().exitSinglePlayer());
  let profile = newCollection(today);
  for (const stop of route) {
    assert.equal(map(profile).match(/disabled=""/g)?.length ?? 0, 2 - stop.index);
    const game = play(stop, t);
    const before = profile;
    profile = creditMatch(before, game, stop);
    assert.equal(profile.adventurePlaces[stop.index], game.finishOrder.indexOf('human') + 1);
    const final = stop.index === 2;
    const base = 20 + (game.finishOrder[0] === 'human' ? 20 : 0) + (stop.index === 1 ? 20 : 0);
    assert.equal(profile.xp - before.xp, base + (final ? routeBonus : 0));
    assert.equal(creditMatch(profile, game, stop), profile);
    const replay = play(stop, t);
    assert.deepEqual(replay.finishOrder, game.finishOrder);
    assert.equal(creditMatch(profile, replay, stop), profile);
    const result = renderToStaticMarkup(<Standings state={game} profile={profile} saved connected
      solo={{ series: state().series, difficulty: stop.difficulty, adventure: stop, nextStop() {} }}
      onExit={() => {}} onReplay={() => {}} alert={null} />);
    assert.match(result, /Retry this deal/);
    assert.doesNotMatch(result, /New rivals|Winner leads/);
    assert.ok(result.includes(final ? 'View route' : 'Next stop'));
    if (final) assert.match(result, /Voyage complete!.*Includes 40 XP for the voyage/);
  }
  assert.equal(profile.games, 3);
  assert.match(map(profile), /Voyage complete!/);
  assert.deepEqual(profile.equipped, newCollection(today).equipped);
});

test('a better finish updates only best place, and expired or skipped stops grant nothing', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.after(() => state().exitSinglePlayer());
  const game = play(route[0], t);
  const empty = newCollection(today);
  const previous = { ...empty, adventurePlaces: [2], games: 1, dailyGames: 1, xp: 20 };
  const winner = state().game!.getStateForPlayer(game.finishOrder[0]);
  assert.deepEqual(creditMatch(previous, winner, route[0]), { ...previous, adventurePlaces: [1] });
  assert.equal(creditMatch(empty, game, route[1]), empty);
  const next = newCollection('2026-12-28');
  assert.equal(creditMatch(next, game, route[0]), next);
  const expired = renderToStaticMarkup(<Standings state={game} profile={next} saved connected
    solo={{ series: state().series, difficulty: route[0].difficulty, adventure: route[0], nextStop() {} }}
    onExit={() => {}} onReplay={() => {}} alert={null} />);
  assert.match(expired, /New day, new route/);
  assert.match(expired, /View route/);
  assert.doesNotMatch(expired, /Retry this deal|Next stop|Recording your finish|Stop complete!/);
  assert.deepEqual(savedPlaces([2, 0, 1]), [2]);
  assert.deepEqual(savedPlaces([1, 4]), [1]);
  assert.deepEqual(savedPlaces('123'), []);
});

test('two tabs share one reward and reset the route at midnight without losing XP', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.after(() => state().exitSinglePlayer());
  let day = today;
  let raw: string | null = null;
  const storage = { getItem: () => raw, setItem: (_key: string, value: string) => { raw = value; } };
  const tab = () => createCollectionStore(() => storage, () => day, async (_, write) => write());
  const a = tab();
  const b = tab();
  const first = play(route[0], t);
  const other = play(route[0], t);
  await Promise.all([a.finish(first, route[0]), b.finish(other, route[0])]);
  const restored = tab();
  restored.refresh();
  const profile = restored.store.getState().profile;
  assert.equal(profile.games, 1);
  assert.equal(profile.adventurePlaces.length, 1);
  day = '2026-12-28';
  restored.refresh();
  assert.deepEqual(restored.store.getState().profile.adventurePlaces, []);
  assert.equal(restored.store.getState().profile.xp, profile.xp);
});
