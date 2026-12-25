import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { TienLenGame } from '@tienlen/engine';
import { DEFAULT_GAME_SETTINGS } from '@tienlen/shared';
import { createCollectionStore, localDay } from '../src/stores/collection-store';
import { catalog, categories, creditMatch, equip, isUnlocked, levelFor, newCollection, openMoonlitGift, starter } from '../src/lib/collection';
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

// Node 22 CI lacks Web Locks. Use the native API when available and a
// shared queue for the same exclusive callbacks on older test runners.
let queue = Promise.resolve();
function queuedRequest(_name: string, write: () => void) {
  queue = queue.then(write);
  return queue;
}

function openTab(storage: Parameters<typeof createCollectionStore>[0], today?: () => string) {
  return createCollectionStore(storage, today, globalThis.navigator?.locks ? undefined : queuedRequest);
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

test('a loss counts toward the daily goal, which pays only once per local day', async () => {
  let date = localDay(new Date(2026, 11, 31, 23, 59));
  const memory = storage();
  const session = openTab(() => memory, () => date);
  const profile = () => session.store.getState().profile;
  await session.finish(finish(false));
  assert.equal(profile().xp, 20);
  assert.equal(profile().wins, 0);
  assert.equal(isUnlocked(profile(), 'portrait', 'panda'), true);
  await session.finish(finish());
  assert.equal(profile().xp, 80);
  assert.equal(profile().reward?.dailyBonus, true);
  await session.finish(finish(false));
  assert.equal(profile().reward?.dailyBonus, false);
  assert.equal(profile().xp, 100);
  assert.equal(levelFor(profile().xp), 2);
  assert.ok(profile().reward?.unlocks.includes('Midnight Market'));
  date = localDay(new Date(2027, 0, 1));
  session.refresh();
  assert.equal(profile().dailyGames, 0);
  assert.equal(profile().games, 3);
  await session.finish(finish(false));
  await session.finish(finish(false));
  assert.equal(profile().xp, 160);
});

test('the fifth win opens the blossom table and crown; every item is earnable', () => {
  let profile = newCollection('2026-11-30');
  assert.equal(isUnlocked(profile, 'back', 'lotus'), false);
  for (let i = 0; i < 4; i++) profile = creditMatch(profile, finish());
  const choice = { theme: 'blossom', back: 'sakura', portrait: 'flower-pig' } as const;
  assert.equal(equip(profile, choice), profile);
  profile = creditMatch(profile, finish());
  assert.deepEqual(profile.reward?.unlocks, ['Cherry Blossom', 'Flower Crown Pig']);
  assert.deepEqual(equip(profile, choice).equipped, choice);
  for (let i = 0; i < 5; i++) profile = creditMatch(profile, finish(false));
  assert.equal(isUnlocked(profile, 'back', 'koi'), false);
  // Finish with an empty hand on nine different days with a card-count goal.
  for (let day = 3; day <= 27; day += 3) {
    profile = creditMatch({ ...profile, date: '2026-12-' + day, dailyGames: 0, progress: {} }, finish());
  }
  assert.ok(profile.lanterns >= 9);
  assert.equal(isUnlocked(profile, 'theme', 'moonlit'), false);
  assert.equal(isUnlocked(profile, 'back', 'moonlit'), false);
  profile = openMoonlitGift(profile);
  for (const key of categories) {
    for (const item of catalog[key]) assert.ok(isUnlocked(profile, key, item.id), item.name);
  }
});

test('an older server can credit a win without inventing missing card counts', () => {
  const match = finish();
  delete match.myPlayStats;
  const profile = creditMatch(newCollection('2026-12-9'), match);
  assert.equal(profile.xp, 40);
  assert.deepEqual(profile.progress, { cards: 0, pairs: 0, wins: 1 });
  assert.equal(profile.lanterns, 1);
  assert.deepEqual(profile.reward?.challenges, ['Win a game']);
  assert.equal(isUnlocked(profile, 'back', 'lotus'), true);
  assert.equal(isUnlocked(profile, 'back', 'koi'), false);
});

test('two tabs earn lanterns once, retain equipped rewards and reset goals at midnight', async () => {
  let date = '2026-12-9';
  const memory = storage();
  const first = openTab(() => memory, () => date);
  const second = openTab(() => memory, () => date);
  const result = finish();
  await Promise.all([first.finish(result), second.finish(structuredClone(result))]);
  const profile = () => second.store.getState().profile;
  second.refresh();
  assert.equal(profile().games, 1);
  assert.equal(profile().lanterns, 2);
  assert.deepEqual(profile().progress, { cards: 8, pairs: 0, wins: 1 });
  await first.finish(finish());
  await second.equip({ category: 'back', id: 'lotus' });
  assert.equal(profile().lanterns, 2);
  assert.equal(profile().xp, 100);
  const reload = openTab(() => memory, () => date);
  reload.refresh();
  assert.equal(reload.store.getState().profile.equipped.back, 'lotus');
  date = '2026-12-10';
  second.refresh();
  await second.finish(result);
  assert.deepEqual(profile().progress, {});
  assert.equal(profile().dailyGames, 0);
  assert.equal(profile().lanterns, 2);
  assert.equal(profile().equipped.back, 'lotus');
  await second.finish(finish(false));
  assert.equal(profile().progress.topTwo, 1);
  await second.finish(finish(false));
  assert.equal(profile().progress.topTwo, 2);
  assert.equal(profile().lanterns, 3);
});

test('the gift unlocks both items once without spending lanterns or changing the current outfit', async () => {
  const memory = storage();
  const tab = openTab(() => memory, () => '2026-12-9');
  const profile = () => tab.store.getState().profile;
  await tab.finish(finish());
  await tab.equip({ category: 'theme', id: 'bamboo' });
  await tab.equip({ category: 'back', id: 'moonlit' });
  assert.equal(profile().equipped.back, 'ruby');
  const before = profile();
  await tab.openGift();
  await tab.openGift();
  assert.deepEqual(profile(), { ...before, moonlitGift: true });
  const other = openTab(() => memory, () => '2026-12-10');
  other.refresh();
  assert.equal(isUnlocked(other.store.getState().profile, 'theme', 'moonlit'), true);
  await other.equip({ category: 'portrait', id: 'fox' });
  await tab.equipGift();
  other.refresh();
  const outfit = other.store.getState().profile.equipped;
  assert.deepEqual(outfit, { portrait: 'fox', theme: 'moonlit', back: 'moonlit' });
  await other.equip({ category: 'back', id: 'jade' });
  assert.deepEqual(other.store.getState().profile.equipped, { ...outfit, back: 'jade' });
});

test('invalid saved gift flags are ignored and private tabs can still equip the gift', async () => {
  const memory = storage();
  memory.setItem('', JSON.stringify({ moonlitGift: 'true', equipped: { ...starter, theme: 'moonlit' } }));
  const tab = openTab(() => memory);
  tab.refresh();
  assert.equal(tab.store.getState().profile.moonlitGift, false);
  assert.deepEqual(tab.store.getState().profile.equipped, starter);
  const privateTab = openTab(() => { throw new Error('no storage'); });
  await privateTab.equipGift();
  assert.equal(privateTab.store.getState().saved, false);
  assert.equal(privateTab.store.getState().profile.equipped.theme, 'moonlit');
});

test('older saves retain equipment and XP, and malformed counts cannot bypass locks', () => {
  const memory = storage();
  const date = '2026-12-9';
  const session = openTab(() => memory, () => date);
  const old = { games: 2, wins: 1, xp: 80, dailyGames: 2, date, equipped: { ...starter, back: 'moon' } };
  memory.setItem('', JSON.stringify(old));
  session.refresh();
  assert.deepEqual(session.store.getState().profile, { ...newCollection(date), ...old });
  memory.setItem('', JSON.stringify({ ...old, lanterns: '9', progress: { cards: -1, pairs: '1', red: 4 } }));
  session.refresh();
  const { lanterns, progress } = session.store.getState().profile;
  assert.equal(lanterns, 0);
  assert.deepEqual(progress, { cards: 0, pairs: 0, wins: 0 });
});

test('overlapping finishes preserve both matches and pay the daily bonus once', async () => {
  const memory = storage();
  const win = finish();
  const loss = finish(false);
  const other = openTab(() => memory);
  let pending: Promise<void> | undefined;
  // Make the other tab submit just after the first reads, before it writes.
  const first = openTab(() => ({
    ...memory,
    getItem() {
      const snapshot = memory.getItem();
      pending ??= other.finish(loss);
      return snapshot;
    },
  }));
  await first.finish(win);
  assert.ok(pending);
  await pending;
  first.refresh();
  other.refresh();
  for (const tab of [first, other]) {
    const { games, dailyGames, wins, xp, recent } = tab.store.getState().profile;
    assert.deepEqual({ games, dailyGames, wins, xp }, { games: 2, dailyGames: 2, wins: 1, xp: 80 });
    assert.deepEqual(new Set(recent), new Set([win.matchId, loss.matchId]));
  }
  await Promise.all([first.finish(win), other.finish(loss)]);
  assert.equal(first.store.getState().profile.xp, 80);
  assert.equal(other.store.getState().profile.xp, 80);
});

test('queued equipment reads the profile after the lock is granted', async () => {
  const memory = storage();
  const other = openTab(() => memory);
  const gate = Promise.withResolvers<void>();
  const tab = createCollectionStore(() => memory, undefined, async (name, write) => {
    assert.equal(name, 'tien-len:collection:v1');
    await gate.promise;
    write();
  });
  const pending = tab.equip({ category: 'theme', id: 'bamboo' });
  assert.equal(memory.getItem(), null);
  await other.finish(finish());
  gate.resolve();
  await pending;
  other.refresh();
  const { games, xp, equipped } = other.store.getState().profile;
  assert.equal(games, 1);
  assert.equal(xp, 40);
  assert.equal(equipped.theme, 'bamboo');
});

test('a denied lock keeps progress in memory without overwriting shared storage', async () => {
  const memory = storage();
  const other = openTab(() => memory);
  await other.finish(finish());
  const saved = memory.getItem();
  const tab = createCollectionStore(() => memory, undefined, async () => {
    throw new Error('lock access denied');
  });
  const result = finish(false);
  await tab.finish(result);
  await tab.finish(result);
  await tab.equip({ category: 'portrait', id: 'fox' });
  assert.equal(memory.getItem(), saved);
  assert.equal(tab.store.getState().saved, false);
  assert.equal(tab.store.getState().profile.xp, 80);
  assert.equal(tab.store.getState().profile.equipped.portrait, 'fox');
});

test('fresh tabs restore a mixed look, count one result once, and keep later progress', async () => {
  const memory = storage();
  const first = openTab(() => memory);
  const other = openTab(() => memory);
  other.refresh();
  const result = finish();
  await first.finish(result);
  const choice = { ...starter, theme: 'bamboo', portrait: 'fox' } as const;
  await first.equip({ category: 'theme', id: choice.theme });
  await first.equip({ category: 'portrait', id: choice.portrait });
  await other.finish(structuredClone(result));
  assert.equal(other.store.getState().profile.games, 1);
  assert.deepEqual(other.store.getState().profile.equipped, choice);
  await other.finish(finish(false));
  first.refresh();
  await first.finish(result);
  assert.equal(first.store.getState().profile.games, 2);
  assert.equal(first.store.getState().profile.xp, 80);
});

test('equipping a stale preview preserves newer choices in other categories', async () => {
  const memory = storage();
  const first = openTab(() => memory);
  const other = openTab(() => memory);
  first.refresh();
  other.refresh();
  const preview = selectionFor(first.store.getState().profile, 'theme', 'bamboo');
  const back = selectionFor(other.store.getState().profile, 'back', 'jade').choice;
  assert.ok(preview.choice && back);
  assert.equal(preview.preview.back, 'ruby');
  await other.equip(back);
  await first.equip(preview.choice);

  const expected = { theme: 'bamboo', back: 'jade', portrait: 'pig' };
  assert.deepEqual(first.store.getState().profile.equipped, expected);
  other.refresh();
  assert.deepEqual(other.store.getState().profile.equipped, expected);
});

test('a preview cannot equip a portrait that the refreshed profile has not unlocked', async () => {
  const memory = storage();
  const tab = openTab(() => memory);
  await tab.finish(finish());
  const fox = selectionFor(tab.store.getState().profile, 'portrait', 'fox').choice;
  assert.ok(fox);
  memory.setItem('', JSON.stringify(newCollection('today')));
  await tab.equip(fox);
  assert.deepEqual(tab.store.getState().profile.equipped, starter);
});

test('refresh keeps the results tab’s reward while syncing equipment and XP from another tab', async () => {
  const memory = storage();
  const results = openTab(() => memory);
  const other = openTab(() => memory);
  const profile = () => results.store.getState().profile;
  const match = finish(false);
  await results.finish(match);
  const reward = profile().reward;
  assert.equal(reward?.matchId, match.matchId);
  assert.equal(reward?.xp, 20);

  other.refresh();
  assert.equal(other.store.getState().profile.reward, undefined);
  await other.equip({ category: 'theme', id: 'bamboo' });
  results.refresh();
  assert.equal(profile().equipped.theme, 'bamboo');
  assert.deepEqual(profile().reward, reward);

  await other.finish(finish());
  results.refresh();
  await results.finish(match);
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

test('invalid storage, locked items and unavailable storage leave the game usable', async () => {
  const memory = storage();
  memory.setItem('', '{broken');
  const session = openTab(() => memory);
  session.refresh();
  assert.deepEqual(session.store.getState().profile.equipped, starter);
  memory.setItem('', JSON.stringify({ xp: -12, games: 'h', wins: 5, equipped: { ...starter, theme: 'blossom' } }));
  session.refresh();
  assert.deepEqual(session.store.getState().profile.equipped, starter);
  assert.equal(session.store.getState().profile.xp, 0);
  const privateTab = openTab(() => { throw new Error('no storage'); });
  await privateTab.finish(finish());
  await privateTab.equip({ category: 'portrait', id: 'fox' });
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
