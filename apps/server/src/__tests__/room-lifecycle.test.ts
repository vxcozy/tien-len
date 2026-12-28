import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { HEART_COOLDOWN_MS, HEART_REPLY_MS, RECONNECT_TIMEOUT_MS, CreateRoomSchema } from '@tienlen/shared';
import { RoomManager } from '../rooms/room-manager.js';
import type { Room } from '../rooms/room.js';

function start(t: TestContext, guests = ['b', 'c'], turnTimeoutSeconds = 30,
  onAutoMove?: (room: Room) => void, bestOf?: 3 | 5) {
  const removals: string[] = [];
  const manager = new RoomManager((_room, id, reason) => removals.push(`${id}:${reason}`), onAutoMove);
  t.after(() => manager.destroy());
  const room = manager.createRoom('a', 'A');
  room.updateSettings({
    turnTimeoutSeconds,
    ...(bestOf && { tableForTwo: true, bestOf }),
    instantWins: {
      dragon: false, fourTwos: false, sixPairs: false,
      fiveConsecutivePairs: false, threeConsecutiveTriples: false, twoPlusBombs: false,
    },
  });
  for (const id of guests) {
    manager.joinRoom(room.code, id, id);
    room.setReady(id, true);
  }
  room.startGame();
  assert.equal(room.isGameInProgress(), true);
  return { manager, room, removals };
}

function current(room: Room) {
  const state = room.getGameStateForPlayer(room.hostId)!;
  return state.players[state.currentPlayerIndex].id;
}

function playHand(room: Room) {
  const leader = current(room);
  const other = leader === 'a' ? 'b' : 'a';
  for (const card of room.getGameStateForPlayer(leader)!.myHand) {
    room.playCards(leader, [card.id]);
    if (!room.isGameOver()) room.pass(other);
  }
  assert.equal(room.isGameOver(), true);
  return leader;
}

test('only Table for Two accepts a best-of-three or best-of-five series', () => {
  const valid = (bestOf: number, tableForTwo = true) =>
    CreateRoomSchema.safeParse({ settings: { bestOf, tableForTwo } }).success;
  assert.ok(valid(3) && valid(5));
  assert.ok(!valid(4) && !valid(3, false));
});

for (const length of [3, 5] as const) {
  test(`best of ${length} scores once per hand, rotates the lead and resets after a series`, t => {
    const { room } = start(t, ['b'], 30, undefined, length);
    const leader = current(room);
    const target = Math.ceil(length / 2);
    for (let hand = 1; hand <= target; hand++) {
      const id = room.getGameStateForPlayer('a')!.matchId!;
      assert.throws(() => room.setDateReady('a', id, true), /Invalid/);
      assert.equal(playHand(room), leader);
      const score = room.getGameStateForPlayer('a')!.dateNight!;
      assert.deepEqual(score.winners, Array(hand).fill(leader));
      assert.equal(score.champion, hand === target ? leader : undefined);
      assert.throws(() => room.endGame('a'), /both players/i);
      assert.equal(room.setDateReady('b', id, true), false);
      assert.equal(room.setDateReady('b', id, true), false);
      assert.equal(room.setDateReady('a', id, false), false);
      assert.equal(room.getState().rematchOffer?.playerId, 'b');
      room.setDateReady('b', id, false);
      assert.equal(room.getState().rematchOffer, undefined);
      assert.deepEqual(room.getGameStateForPlayer('b')!.dateNight, score);
      room.setDateReady('a', id, true);
      assert.equal(room.setDateReady('b', id, true), true);
      assert.equal(room.getState().rematchOffer, undefined);
      const next = room.getGameStateForPlayer('a')!;
      assert.notEqual(next.matchId, id);
      assert.equal(next.myHand.length, 13);
      assert.deepEqual(next.dateNight?.winners, hand === target ? [] : score.winners);
    }
  });
}

test('paired hearts survive reconnects and accumulate for both partners until a new series', t => {
  const { room, manager } = start(t, ['b'], 30, undefined, 3);
  for (const count of [1, 2]) {
    const id = room.getGameStateForPlayer('a')!.matchId!;
    assert.equal(room.sendHeart('a', id)?.paired, false);
    assert.equal(room.sendHeart('b', id)?.paired, true);
    assert.equal(room.sendHeart('a', id), null);
    manager.handlePlayerDisconnect('a');
    manager.handlePlayerReconnect('a');
    assert.equal(room.getGameStateForPlayer('a')!.pairedHearts, undefined);
    playHand(room);
    for (const player of ['a', 'b']) assert.equal(room.getGameStateForPlayer(player)!.pairedHearts, count);
    room.setDateReady('a', id, true);
    room.setDateReady('b', id, true);
  }
  playHand(room);
  assert.equal(room.getGameStateForPlayer('a')!.pairedHearts, 0);
});

test('a comeback from 0–1 keeps wins with their owners when the leader changes', t => {
  // Keep the standard deck order so the second seat can beat the first 3 with a 4.
  t.mock.method(Math, 'random', () => .99999);
  const { room } = start(t, ['b'], 30, undefined, 3);
  function next() {
    const match = room.getGameStateForPlayer('b')!.matchId!;
    room.setDateReady('a', match, true);
    room.setDateReady('b', match, true);
  }
  assert.equal(playHand(room), 'a');
  next();
  room.playCards('a', ['3s']);
  room.playCards('b', ['4c']);
  room.pass('a');
  assert.equal(playHand(room), 'b');
  const tied = room.getGameStateForPlayer('a')!.dateNight!;
  assert.deepEqual(tied.winners, ['a', 'b']);
  assert.equal(tied.champion, undefined);
  next();
  assert.equal(current(room), 'b');
  assert.equal(playHand(room), 'b');
  const final = room.getGameStateForPlayer('a')!.dateNight!;
  assert.deepEqual(final.winners, ['a', 'b', 'b']);
  assert.equal(final.champion, 'b');
});

test('a dropped connection clears consent, a departed seat cannot carry points to a new partner', t => {
  const { room, manager } = start(t, ['b'], 30, undefined, 3);
  const leader = playHand(room);
  const id = room.getGameStateForPlayer('a')!.matchId!;
  room.setDateReady('b', id, true);
  manager.handlePlayerDisconnect('b');
  assert.equal(room.getState().rematchOffer, undefined);
  assert.throws(() => room.setDateReady('a', id, true), /connected/);
  manager.handlePlayerReconnect('b');
  assert.deepEqual(room.getGameStateForPlayer('b')!.dateNight?.winners, [leader]);
  assert.throws(() => room.setDateReady('a', 'stale', true), /Invalid/);
  room.setDateReady('a', id, true);
  room.setDateReady('b', id, true);
  manager.removePlayerFromCurrentRoom('b');
  const score = room.getGameStateForPlayer('a')!.dateNight!;
  assert.equal(score.interrupted, true);
  assert.deepEqual(score.winners, [leader]);
  assert.equal(score.champion, undefined);
  room.endGame('a');
  manager.joinRoom(room.code, 'c', 'C');
  room.setReady('c', true);
  room.startGame();
  assert.deepEqual(room.getGameStateForPlayer('c')!.dateNight?.winners, []);
});

test('family rooms accept bounded reactions from live players and keep hearts private', t => {
  const { room } = start(t);
  const id = room.getGameStateForPlayer('a')!.matchId!;
  assert.equal(room.sendHeart('a', id), null);
  assert.equal(room.react('a', id, 'wave')?.kind, 'wave');
  assert.equal(room.react('a', id, 'cheers'), null);
  room.markDisconnected('b', () => {});
  assert.equal(room.react('b', id, 'tease'), null);
  assert.equal(room.react('c', id, 'gg')?.kind, 'gg');
});

test('only seated partners can react, with a cooldown independent of hearts and turns', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'] });
  const { room } = start(t, ['b'], 30, undefined, 3);
  const before = room.getGameStateForPlayer('a')!;
  const id = before.matchId!;
  assert.equal(room.react('a', id, 'other'), null);
  assert.equal(room.react('x', id, 'laugh'), null);
  assert.equal(room.react('a', 'old', 'laugh'), null);
  assert.equal(room.react('a', id, 'laugh')?.kind, 'laugh');
  assert.equal(room.react('a', id, 'tease'), null);
  assert.ok(room.sendHeart('a', id));
  assert.equal(room.react('b', id, 'clap')?.kind, 'clap');
  t.mock.timers.tick(3000);
  assert.equal(room.react('a', id, 'tease')?.kind, 'tease');
  assert.deepEqual(room.getGameStateForPlayer('a'), before);
  playHand(room);
  assert.equal(room.react('b', id, 'laugh'), null);
});

test('table hearts pair once per exchange without changing either hand or the turn deadline', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const manager = new RoomManager();
  t.after(() => manager.destroy());
  const room = manager.createRoom('a', 'A');
  room.updateSettings({
    tableForTwo: true,
    instantWins: {
      dragon: false, fourTwos: false, sixPairs: false,
      fiveConsecutivePairs: false, threeConsecutiveTriples: false, twoPlusBombs: false,
    },
  });
  manager.joinRoom(room.code, 'b', 'B');
  room.setReady('b', true);
  assert.equal(room.sendHeart('a', 'old'), null);
  room.startGame();
  const before = room.getPlayerIds().map(id => room.getGameStateForPlayer(id)!);
  const matchId = before[0].matchId!;
  assert.equal(room.sendHeart('c', matchId), null);
  assert.equal(room.sendHeart('a', 'old'), null);
  assert.deepEqual(room.sendHeart('a', matchId), { matchId, playerId: 'a', paired: false });
  t.mock.timers.tick(HEART_REPLY_MS - 1);
  assert.equal(room.sendHeart('a', matchId), null);
  assert.equal(room.sendHeart('b', matchId)?.paired, true);
  t.mock.timers.tick(HEART_COOLDOWN_MS - HEART_REPLY_MS + 1);
  assert.equal(room.sendHeart('a', matchId)?.paired, false);
  t.mock.timers.tick(HEART_REPLY_MS);
  assert.equal(room.sendHeart('b', matchId)?.paired, false);
  room.markDisconnected('b', () => {});
  t.mock.timers.tick(HEART_COOLDOWN_MS - HEART_REPLY_MS);
  assert.equal(room.sendHeart('a', matchId), null);
  room.markReconnected('b');
  assert.equal(room.sendHeart('a', matchId)?.paired, false);
  assert.deepEqual(room.getPlayerIds().map(id => room.getGameStateForPlayer(id)), before);
  playHand(room);
  assert.equal(room.getGameStateForPlayer('a')!.pairedHearts, 1);
  room.endGame('a');
  room.setReady('b', true);
  room.startGame();
  playHand(room);
  assert.equal(room.getGameStateForPlayer('b')!.pairedHearts, 0);
});

test('a two-seat invite survives sharing, reserves both seats and expires after grace', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const manager = new RoomManager();
  t.after(() => manager.destroy());
  const room = manager.createRoom('a', 'A');
  room.updateSettings({ tableForTwo: true, maxPlayers: 8 });
  assert.equal(room.getSettings().maxPlayers, 2);
  assert.throws(() => room.updateSettings({ maxPlayers: 3 }), /two seats/);
  manager.handlePlayerDisconnect('a');
  t.mock.timers.tick(RECONNECT_TIMEOUT_MS - 1);
  manager.joinRoom(room.code, 'b', 'B');
  room.setReady('b', true);
  assert.equal(room.canStart(), false);
  assert.throws(() => manager.joinRoom(room.code, 'c', 'C'), /full/);
  assert.equal(manager.handlePlayerReconnect('a'), room);
  t.mock.timers.tick(RECONNECT_TIMEOUT_MS);
  assert.equal(room.canStart(), true);
  manager.handlePlayerDisconnect('a');
  t.mock.timers.tick(RECONNECT_TIMEOUT_MS);
  assert.equal(room.hostId, 'b');
  manager.handlePlayerDisconnect('b');
  t.mock.timers.tick(RECONNECT_TIMEOUT_MS);
  assert.equal(manager.getRoom(room.code), undefined);
});

test('an offline opener keeps their seat through grace, then the next player can play', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { manager, room, removals } = start(t);
  const opener = current(room);
  manager.handlePlayerDisconnect(opener);
  t.mock.timers.tick(RECONNECT_TIMEOUT_MS - 1);
  assert.equal(room.getPlayer(opener)?.isConnected, false);
  assert.equal(current(room), opener);
  assert.deepEqual(removals, []);

  t.mock.timers.tick(1);
  assert.deepEqual(removals, [`${opener}:timeout`]);
  assert.equal(manager.handlePlayerReconnect(opener), undefined);
  assert.equal(room.getGameStateForPlayer(opener), null);
  const next = current(room);
  assert.notEqual(next, opener);
  const hand = room.getGameStateForPlayer(next)!.myHand;
  room.playCards(next, [hand[0].id]);
  assert.equal(room.getGameStateForPlayer(next)!.myHand.length, hand.length - 1);
});

test('reconnecting before expiry preserves the hand and cancels the forfeit', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  // Let the disconnect grace period elapse twice within a single legal turn.
  const { manager, room, removals } = start(t, ['b'], 90);
  const id = current(room);
  const before = room.getGameStateForPlayer(id);
  manager.handlePlayerDisconnect(id);
  t.mock.timers.tick(RECONNECT_TIMEOUT_MS - 1);
  assert.equal(manager.handlePlayerReconnect(id), room);
  t.mock.timers.tick(RECONNECT_TIMEOUT_MS);
  assert.equal(room.getPlayer(id)?.isConnected, true);
  assert.deepEqual(room.getGameStateForPlayer(id), before);
  assert.deepEqual(removals, []);

  manager.handlePlayerDisconnect(id);
  t.mock.timers.tick(RECONNECT_TIMEOUT_MS);
  assert.equal(room.isGameOver(), true);
  assert.deepEqual(room.getFinishOrder(), [room.hostId, id]);
  assert.deepEqual(removals, [`${id}:timeout`]);
});

test('host departure promotes a connected player without granting power to force a win', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { manager, room, removals } = start(t);
  manager.handlePlayerDisconnect('b');
  manager.removePlayerFromCurrentRoom('a');
  assert.equal(room.hostId, 'c');
  assert.deepEqual(room.getState().players.filter(p => p.isHost).map(p => p.id), ['c']);
  assert.throws(() => manager.kickPlayer('a', 'b'), /Only the host/);
  assert.throws(() => manager.kickPlayer('c', 'c'), /Cannot kick/);
  assert.throws(() => manager.kickPlayer('c', 'b'), /lobby/);
  assert.equal(room.isGameInProgress(), true);
  assert.equal(manager.getRoomForPlayer('b'), room);
  t.mock.timers.tick(RECONNECT_TIMEOUT_MS);
  assert.equal(room.isGameOver(), true);
  assert.equal(room.getFinishOrder()[0], 'c');
  for (const id of ['a', 'b']) {
    assert.equal(manager.getRoomForPlayer(id), undefined);
    assert.equal(manager.handlePlayerReconnect(id), undefined);
    assert.equal(room.getGameStateForPlayer(id), null);
  }
  const other = manager.createRoom('b', 'B');
  assert.throws(() => manager.kickPlayer('c', 'b'), /Player not found/);
  t.mock.timers.tick(RECONNECT_TIMEOUT_MS);
  assert.equal(manager.getRoomForPlayer('b'), other);
  assert.deepEqual(removals, ['a:leave', 'b:timeout']);
});

test('lobby kicks remove the seat and cancel any prior disconnect timer', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { manager, room, removals } = start(t, ['b']);
  manager.removePlayerFromCurrentRoom('b');
  room.endGame('a');
  manager.joinRoom(room.code, 'b', 'B');
  room.markDisconnected('b', () => assert.fail('obsolete timer fired'));
  manager.kickPlayer('a', 'b');
  const other = manager.createRoom('b', 'B');
  t.mock.timers.tick(RECONNECT_TIMEOUT_MS);
  assert.equal(room.hasPlayer('b'), false);
  assert.equal(manager.getRoomForPlayer('b'), other);
  assert.deepEqual(removals, ['b:leave', 'b:kick']);
});

test('turn clock leads 3♠, auto-passes, and stops on game end and destruction', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1000 });
  const moves: string[] = [];
  const { room, manager } = start(t, ['b', 'c', 'd'], 10, r => {
    moves.push(r.getGameStateForPlayer('a')!.turnHistory.at(-1)!.action);
  });
  const opener = current(room);
  assert.equal(room.getGameStateForPlayer(opener)?.turnDeadline, 11000);
  t.mock.timers.tick(9999);
  assert.throws(() => room.pass(opener));
  assert.equal(moves.length, 0);
  t.mock.timers.tick(1);
  const after = room.getGameStateForPlayer(opener)!;
  assert.equal(after.currentCombination?.highCard.id, '3s');
  assert.equal(after.turnDeadline, 21000);
  t.mock.timers.tick(10000);
  assert.deepEqual(moves, ['play', 'pass']);
  for (const id of ['b', 'c', 'd']) manager.removePlayerFromCurrentRoom(id);
  assert.equal(room.isGameOver(), true);
  assert.equal(room.getGameStateForPlayer('a')?.turnDeadline, undefined);
  t.mock.timers.tick(10000);
  room.endGame('a');
  manager.joinRoom(room.code, 'b', 'B');
  room.setReady('b', true);
  room.startGame();
  manager.destroy();
  t.mock.timers.tick(10000);
  assert.deepEqual(moves, ['play', 'pass']);
});

test('a reconnect cannot renew a turn, and a real play cancels the old timeout', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { room, manager } = start(t, ['b'], 10);
  const opener = current(room);
  t.mock.timers.tick(4000);
  room.playCards(opener, [room.getGameStateForPlayer(opener)!.myHand[0].id]);
  const next = current(room);
  t.mock.timers.tick(6000);
  assert.equal(current(room), next);
  manager.handlePlayerDisconnect(next);
  t.mock.timers.tick(5000);
  assert.equal(current(room), next);
  manager.handlePlayerReconnect(next);
  assert.equal(current(room), opener);
  assert.equal(room.getGameStateForPlayer(opener)?.turnHistory.at(-1)?.action, 'pass');
  assert.equal(room.getGameStateForPlayer(opener)?.turnDeadline, 25000);
});

test('the host cannot kick an active opponent, and idle play eventually finishes', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { room, manager } = start(t, ['b']);
  assert.throws(() => manager.kickPlayer('a', 'b'), /lobby/);
  assert.deepEqual(room.getFinishOrder(), []);
  const leader = current(room);
  for (let i = 0; i < 25; i++) t.mock.timers.tick(30000);
  assert.equal(room.isGameOver(), true);
  assert.equal(room.getFinishOrder()[0], leader);
  assert.throws(() => manager.kickPlayer('a', 'b'), /lobby/);
});

test('only the host can reset a finished game and the winner can lead the rematch', t => {
  const { manager, room } = start(t, ['b', 'c', 'd']);
  assert.throws(() => room.endGame('a'), /not over/);
  // All cards are dealt. B can beat the opening 3 of spades, then lead each round.
  room.playCards(current(room), ['3s']);
  for (let turn = 0; turn < 60 && room.isGameInProgress(); turn++) {
    const id = current(room);
    const state = room.getGameStateForPlayer(id)!;
    if (id === 'b' || !state.currentCombination) room.playCards(id, [state.myHand[0].id]);
    else room.pass(id);
    if (room.getFinishOrder()[0] === 'b') break;
  }
  assert.equal(room.getFinishOrder()[0], 'b');
  manager.removePlayerFromCurrentRoom('c');
  manager.removePlayerFromCurrentRoom('d');
  assert.throws(() => room.endGame('b'), /Only the host/);
  room.endGame('a');
  assert.equal(room.getGameStateForPlayer('b'), null);
  assert.ok(room.getState().players.every(p => !p.isReady));
  assert.equal(room.canStart(), false);
  room.setReady('b', true);
  room.startGame();
  assert.equal(current(room), 'b');
  assert.equal(room.getGameStateForPlayer('b')!.isFirstGame, false);
  assert.deepEqual(room.getFinishOrder(), []);
});

test('a guest disconnected at results can reconnect after the host resets the room', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { manager, room } = start(t, ['b']);
  const leader = current(room);
  const other = leader === 'a' ? 'b' : 'a';
  for (const card of room.getGameStateForPlayer(leader)!.myHand) {
    room.playCards(leader, [card.id]);
    if (!room.isGameOver()) room.pass(other);
  }
  manager.handlePlayerDisconnect('b');
  assert.equal(room.getPlayer('b')?.isConnected, false);
  room.endGame('a');
  assert.equal(manager.handlePlayerReconnect('b'), room);
  t.mock.timers.tick(RECONNECT_TIMEOUT_MS);
  assert.equal(room.getGameStateForPlayer('b'), null);
  assert.equal(room.getPlayer('b')?.isReady, false);
  room.setReady('b', true);
  room.startGame();
  assert.equal(current(room), leader);
});

test('disabling winnerLeads restores the opening rule for the next deal', t => {
  const { manager, room } = start(t, ['b']);
  manager.removePlayerFromCurrentRoom('b');
  assert.equal(room.getFinishOrder()[0], 'a');
  room.endGame('a');
  room.updateSettings({ winnerLeads: false });
  for (const id of ['b', 'c', 'd']) {
    manager.joinRoom(room.code, id, id);
    room.setReady(id, true);
  }
  room.startGame();
  const opener = room.getGameStateForPlayer(current(room))!;
  assert.equal(opener.isFirstGame, false);
  assert.equal(opener.isFirstTurnOfGame, true);
  assert.ok(opener.myHand.some(card => card.id === '3s'));
});

test('lobby disconnects are immediate and failed joins preserve the original room', t => {
  const { manager, room } = start(t);
  const other = manager.createRoom('d', 'D');
  other.updateSettings({ instantWins: { dragon: false } });
  assert.equal(other.getSettings().instantWins.dragon, false);
  assert.equal(other.getSettings().instantWins.fourTwos, true);
  assert.throws(() => manager.joinRoom(room.code, 'd', 'D'), /in progress/);
  assert.equal(manager.getRoomForPlayer('d'), other);
  manager.handlePlayerDisconnect('d');
  assert.equal(manager.getRoom(other.code), undefined);
  assert.equal(manager.getRoomForPlayer('d'), undefined);
});
