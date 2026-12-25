import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { TienLenGame } from '@tienlen/engine';
import { DEFAULT_GAME_SETTINGS } from '@tienlen/shared';
import { createCollectionStore, localDay } from '../src/stores/collection-store';
import { catalog, categories, creditMatch, equip, isUnlocked, levelFor, newCollection, starter } from '../src/lib/collection';
import { Standings } from '../src/components/game/standings';
import { PokerTable } from '../src/components/game/poker-table';
import { selectionFor } from '../src/components/collection/collection-screen';

function start(ids = ['a', 'b']) {
  const game = new TienLenGame(ids, new Map(ids.map(id => [id, id.toUpperCase()])), {
    ...DEFAULT_GAME_SETTINGS,
    instantWins: { dragon: false, fourTwos: false, sixPairs: false, fiveConsecutivePairs: false,
      threeConsecutiveTriples: false, twoPlusBombs: false },
  });
  game.start();
  return game;
}

function finish(won = true) {
  const game = start();
  const leader = game.getCurrentPlayerId();
  const other = leader === 'a' ? 'b' : 'a';
  for (const card of game.getStateForPlayer(leader).myHand) {
    game.playCards(leader, [card.id]);
    if (game.getPhase() === 'playing') game.pass(other);
  }
  const result = game.getStateForPlayer(won ? leader : other);
  assert.equal(result.phase, 'gameEnd');
  return result;
}

function storage() {
  let data: string | null = null;
  return {
    getItem: () => data,
    setItem: (_key: string, value: string) => { data = value; },
  };
}

test('active hands, walkovers and re-sent final snapshots never farm XP', () => {
  const initial = newCollection('today');
  const game = start();
  assert.equal(creditMatch(initial, game.getStateForPlayer('a')), initial);
  game.forfeit('b');
  assert.equal(creditMatch(initial, game.getStateForPlayer('a')), initial);
  const result = finish();
  const once = creditMatch(initial, result);
  assert.equal(once.xp, 40);
  assert.equal(once.wins, 1);
  assert.equal(creditMatch(once, structuredClone(result)), once);
  assert.equal(creditMatch(initial, { ...result, matchId: undefined }), initial);
});

test('a forfeited seat receives no progress when the remaining players finish', () => {
  const game = start(['a', 'b', 'c']);
  const leader = game.getCurrentPlayerId();
  const [other, quitter] = ['a', 'b', 'c'].filter(id => id !== leader);
  game.forfeit(quitter);
  for (const card of game.getStateForPlayer(leader).myHand) {
    game.playCards(leader, [card.id]);
    if (game.getPhase() === 'playing') game.pass(other);
  }
  const initial = newCollection('today');
  assert.deepEqual(game.getFinishOrder(), [leader, other, quitter]);
  assert.equal(creditMatch(initial, game.getStateForPlayer(quitter)), initial);
  assert.equal(creditMatch(initial, game.getStateForPlayer(other)).xp, 20);
});

test('a loss counts toward the daily goal, which pays only once per local day', () => {
  let date = localDay(new Date(2026, 11, 31, 23, 59));
  const memory = storage();
  const session = createCollectionStore(() => memory, () => date);
  const profile = () => session.store.getState().profile;
  session.finish(finish(false));
  assert.equal(profile().xp, 20);
  assert.equal(profile().wins, 0);
  assert.equal(isUnlocked(profile(), 'portrait', 'panda'), true);
  session.finish(finish());
  assert.equal(profile().xp, 80);
  assert.equal(profile().reward?.dailyBonus, true);
  session.finish(finish(false));
  assert.equal(profile().reward?.dailyBonus, false);
  assert.equal(profile().xp, 100);
  assert.equal(levelFor(profile().xp), 2);
  assert.ok(profile().reward?.unlocks.includes('Midnight Market'));
  date = localDay(new Date(2027, 0, 1));
  session.refresh();
  assert.equal(profile().dailyGames, 0);
  assert.equal(profile().games, 3);
  session.finish(finish(false));
  session.finish(finish(false));
  assert.equal(profile().xp, 160);
});

test('the fifth win opens the blossom table and crown; every item is earnable', () => {
  let profile = newCollection('today');
  for (let i = 0; i < 4; i++) profile = creditMatch(profile, finish());
  const choice = { theme: 'blossom', back: 'sakura', portrait: 'flower-pig' } as const;
  assert.equal(equip(profile, choice), profile);
  profile = creditMatch(profile, finish());
  assert.deepEqual(profile.reward?.unlocks, ['Cherry Blossom', 'Flower Crown Pig']);
  assert.deepEqual(equip(profile, choice).equipped, choice);
  for (let i = 0; i < 5; i++) profile = creditMatch(profile, finish(false));
  for (const key of categories) {
    for (const item of catalog[key]) assert.ok(isUnlocked(profile, key, item.id), item.name);
  }
});

test('fresh tabs restore a mixed look, count one result once, and keep later progress', () => {
  const memory = storage();
  const first = createCollectionStore(() => memory);
  const other = createCollectionStore(() => memory);
  other.refresh();
  const result = finish();
  first.finish(result);
  const choice = { ...starter, theme: 'bamboo', portrait: 'fox' } as const;
  first.equip({ category: 'theme', id: choice.theme });
  first.equip({ category: 'portrait', id: choice.portrait });
  other.finish(structuredClone(result));
  assert.equal(other.store.getState().profile.games, 1);
  assert.deepEqual(other.store.getState().profile.equipped, choice);
  other.finish(finish(false));
  first.refresh();
  first.finish(result);
  assert.equal(first.store.getState().profile.games, 2);
  assert.equal(first.store.getState().profile.xp, 80);
});

test('equipping a stale preview preserves newer choices in other categories', () => {
  const memory = storage();
  const first = createCollectionStore(() => memory);
  const other = createCollectionStore(() => memory);
  first.refresh();
  other.refresh();
  const preview = selectionFor(first.store.getState().profile, 'theme', 'bamboo');
  const back = selectionFor(other.store.getState().profile, 'back', 'jade').choice;
  assert.ok(preview.choice && back);
  assert.equal(preview.preview.back, 'ruby');
  other.equip(back);
  first.equip(preview.choice);

  const expected = { theme: 'bamboo', back: 'jade', portrait: 'pig' };
  assert.deepEqual(first.store.getState().profile.equipped, expected);
  other.refresh();
  assert.deepEqual(other.store.getState().profile.equipped, expected);
});

test('a preview cannot equip a portrait that the refreshed profile has not unlocked', () => {
  const memory = storage();
  const tab = createCollectionStore(() => memory);
  tab.finish(finish());
  const fox = selectionFor(tab.store.getState().profile, 'portrait', 'fox').choice;
  assert.ok(fox);
  memory.setItem('', JSON.stringify(newCollection('today')));
  tab.equip(fox);
  assert.deepEqual(tab.store.getState().profile.equipped, starter);
});

test('refresh keeps the results tab’s reward while syncing equipment and XP from another tab', () => {
  const memory = storage();
  const results = createCollectionStore(() => memory);
  const other = createCollectionStore(() => memory);
  const profile = () => results.store.getState().profile;
  const match = finish(false);
  results.finish(match);
  const reward = profile().reward;
  assert.equal(reward?.matchId, match.matchId);
  assert.equal(reward?.xp, 20);

  other.refresh();
  assert.equal(other.store.getState().profile.reward, undefined);
  other.equip({ category: 'theme', id: 'bamboo' });
  results.refresh();
  assert.equal(profile().equipped.theme, 'bamboo');
  assert.deepEqual(profile().reward, reward);

  other.finish(finish());
  results.refresh();
  results.finish(match);
  assert.equal(profile().games, 2);
  assert.equal(profile().xp, 80);
  assert.deepEqual(profile().reward, reward);
  const banner = renderToStaticMarkup(
    <Standings state={match} connected alert={null} onExit={() => {}} profile={profile()} />
  );
  assert.match(banner, /\+20 XP/);
  assert.match(banner, /Unlocked Panda/);

  memory.setItem('', JSON.stringify(newCollection('today')));
  results.refresh();
  assert.equal(profile().reward, undefined);
});

test('invalid storage, locked items and unavailable storage leave the game usable', () => {
  const memory = storage();
  memory.setItem('', '{broken');
  const session = createCollectionStore(() => memory);
  session.refresh();
  assert.deepEqual(session.store.getState().profile.equipped, starter);
  memory.setItem('', JSON.stringify({ xp: -12, games: 'h', wins: 5, equipped: { ...starter, theme: 'blossom' } }));
  session.refresh();
  assert.deepEqual(session.store.getState().profile.equipped, starter);
  assert.equal(session.store.getState().profile.xp, 0);
  const privateTab = createCollectionStore(() => { throw new Error('no storage'); });
  privateTab.finish(finish());
  privateTab.equip({ category: 'portrait', id: 'fox' });
  assert.equal(privateTab.store.getState().saved, false);
  assert.equal(privateTab.store.getState().profile.equipped.portrait, 'fox');
});

test('standings celebrate only the matching result and the table uses the selected back', () => {
  const result = finish(false);
  const profile = creditMatch(newCollection('today'), result);
  const look = equip(profile, { ...starter, portrait: 'panda', back: 'jade' });
  const render = (state: typeof result) => renderToStaticMarkup(
    <Standings state={state} connected alert={null} onExit={() => {}} profile={look} saved />
  );
  const markup = render(result);
  assert.match(markup, /\+20 XP/);
  assert.match(markup, /Unlocked Panda/);
  assert.match(markup, /href="\/collection"/);
  assert.match(markup, /data-animal="panda"/);
  assert.doesNotMatch(render(finish()), /Unlocked Panda/);
  const table = renderToStaticMarkup(<PokerTable players={result.players} currentPlayerId="a"
    myPlayerId="a" back={look.equipped.back} currentCombination={null} lastPlayedBy={null} />);
  assert.equal(table.match(/data-back="jade"/g)?.length, 2);
  assert.doesNotMatch(table, /data-back="ruby"/);
});
