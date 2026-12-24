import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { RECONNECT_TIMEOUT_MS } from '@tienlen/shared';
import { RoomManager } from '../rooms/room-manager.js';
import type { Room } from '../rooms/room.js';

function start(t: TestContext, guests = ['b', 'c']) {
  const removals: string[] = [];
  const manager = new RoomManager((_room, id, reason) => removals.push(`${id}:${reason}`));
  t.after(() => manager.destroy());
  const room = manager.createRoom('a', 'A');
  room.updateSettings({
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
  const { manager, room, removals } = start(t, ['b']);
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

test('host departure promotes a connected player and kicking cancels a pending timeout', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { manager, room, removals } = start(t);
  manager.handlePlayerDisconnect('b');
  manager.removePlayerFromCurrentRoom('a');
  assert.equal(room.hostId, 'c');
  assert.deepEqual(room.getState().players.filter(p => p.isHost).map(p => p.id), ['c']);
  assert.throws(() => manager.kickPlayer('a', 'b'), /Only the host/);
  assert.throws(() => manager.kickPlayer('c', 'c'), /Cannot kick/);
  manager.kickPlayer('c', 'b');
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
  assert.deepEqual(removals, ['a:leave', 'b:kick']);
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
