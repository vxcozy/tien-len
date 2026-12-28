import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RoomManager } from '../rooms/room-manager.js';
import { PlayerRecords } from '../player-records.js';
import { CreateRoomSchema, RoomSettingsSchema } from '@tienlen/shared';

const seats = ['a', 'b', 'c', 'd'].map(id => ({ id, name: id }));
function manager(records: PlayerRecords) {
  return new RoomManager(undefined, undefined,
    room => records.settle(room.publicResult()),
    (match, ids, stake) => records.reserve(match, ids, stake));
}

test('first out collects all four entries immediately, once, without changing rank', t => {
  const records = new PlayerRecords(':memory:');
  const rooms = manager(records);
  t.after(() => { rooms.destroy(); records.close(); });
  const room = rooms.startPublicTable(seats, 25);
  const state = room.getGameStateForPlayer('a')!;
  const first = state.players[state.currentPlayerIndex].id;
  for (const { id } of seats) assert.equal(records.read(id).gold, 275);
  for (const card of room.getGameStateForPlayer(first)!.myHand) {
    room.playCards(first, [card.id]);
    while (!room.isGameOver()) {
      const snapshot = room.getGameStateForPlayer(first)!;
      if (!snapshot.currentCombination) break;
      room.pass(snapshot.players[snapshot.currentPlayerIndex].id);
    }
  }
  assert.deepEqual(room.getFinishOrder(), [first]);
  assert.equal(room.getGameStateForPlayer(first)?.publicRecord?.goldChange, 75);
  records.settle(room.publicResult());
  for (const { id } of seats) {
    assert.equal(records.read(id).gold, id === first ? 375 : 275);
    assert.equal(records.read(id).games, 1);
  }
  assert.deepEqual(records.leaderboard(first), []);
});

test('forfeit costs the entry, walkover refunds the survivor and an unaffordable deal is atomic', t => {
  const records = new PlayerRecords(':memory:');
  const rooms = manager(records);
  t.after(() => { rooms.destroy(); records.close(); });
  for (let i = 0; i < 3; i++) {
    rooms.startPublicTable(seats.slice(0, 2), 100);
    rooms.removePlayerFromCurrentRoom('b');
    rooms.removePlayerFromCurrentRoom('a');
  }
  assert.equal(records.read('a').gold, 300);
  assert.equal(records.read('b').gold, 0);
  assert.throws(() => rooms.startPublicTable(seats, 100), /Insufficient/);
  assert.equal(records.read('a').gold, 300);
  assert.equal(rooms.getRoomCount(), 0);
  assert.equal(rooms.getRoomForPlayer('a'), undefined);
  assert.ok(rooms.startPublicTable(seats).isGameInProgress());
});

test('restart refunds a pending table once and private clients cannot opt other seats in', t => {
  const path = mkdtempSync(join(tmpdir(), 'tables-'));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  const file = join(path, 'table.sqlite');
  const records = new PlayerRecords(file);
  records.reserve('interrupted', ['a', 'b'], 25);
  assert.equal(records.read('a').gold, 275);
  records.close();
  for (let i = 0; i < 2; i++) {
    const reopened = new PlayerRecords(file);
    assert.equal(reopened.read('a').gold, 300);
    reopened.close();
  }
  for (const schema of [RoomSettingsSchema, CreateRoomSchema]) {
    const request = schema.parse({ settings: { stake: 25 } });
    assert.ok(!('stake' in request.settings));
  }
});
