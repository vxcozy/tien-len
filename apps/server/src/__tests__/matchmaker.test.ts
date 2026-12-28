import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import type { Socket } from 'socket.io';
import { PlayerRecords } from '../player-records.js';
import { Matchmaker } from '../rooms/matchmaker.js';
import { RoomManager } from '../rooms/room-manager.js';
import type { Room } from '../rooms/room.js';

function setup(t: TestContext) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const tables: Room[] = [];
  const records = new PlayerRecords(':memory:');
  t.after(() => records.close());
  const rooms = new RoomManager(undefined, undefined, room => records.settle(room.publicResult()),
    (match, ids, stake) => records.reserve(match, ids, stake));
  const queue = new Matchmaker(rooms, room => tables.push(room), records);
  t.after(() => { queue.destroy(); rooms.destroy(); });
  function ticket(id: string) {
    const socket = Object.assign(new EventEmitter(), { id: crypto.randomUUID(), connected: true, data: { userId: id } });
    queue.register(socket as unknown as Socket);
    const join = (stake: unknown = 0) => {
      let response: { error?: string; success?: boolean } = {};
      socket.emit('quick_join', { name: id, stake }, (value: typeof response) => { response = value; });
      return response;
    };
    return { socket, join };
  }
  return { tables, rooms, ticket };
}

test('paid queues never mix with free or differently priced tickets', t => {
  const { ticket, tables } = setup(t);
  assert.ok(ticket('bad').join(-50).error);
  assert.ok(ticket('bad-type').join('25').error);
  ticket('a').join();
  ticket('b').join(25);
  ticket('c').join(100);
  t.mock.timers.tick(8000);
  assert.equal(tables.length, 0);
  ticket('d').join(25);
  t.mock.timers.tick(8000);
  assert.deepEqual(tables[0].getPlayerIds(), ['b', 'd']);
  assert.equal(tables[0].getSettings().stake, 25);
});

test('a replacement connection can release its old ticket before transport timeout', t => {
  const { ticket, tables } = setup(t);
  const old = ticket('a');
  const other = ticket('b');
  assert.ok(old.join(100).success);
  assert.ok(other.join(100).success);
  const fresh = ticket('a');
  fresh.socket.emit('quick_cancel', { previousSocketId: other.socket.id }, () => {});
  assert.ok(fresh.join().error);
  fresh.socket.emit('quick_cancel', { previousSocketId: old.socket.id }, () => {});
  assert.ok(fresh.join().success);
  old.socket.emit('disconnect');
  ticket('c').join();
  t.mock.timers.tick(8000);
  assert.equal(tables.length, 1);
  assert.deepEqual(tables[0].getPlayerIds(), ['a', 'c']);
  assert.equal(tables[0].getSettings().stake, 0);
});

test('tickets are per player, cancellation and disconnect leave no ghost seats', t => {
  const { ticket, rooms, tables } = setup(t);
  const a = ticket('a');
  assert.ok(a.join().success);
  assert.ok(ticket('a').join().error);
  t.mock.timers.tick(60000);
  assert.equal(rooms.getRoomCount(), 0);
  const b = ticket('b');
  b.join();
  b.socket.emit('quick_cancel', {}, () => {});
  const c = ticket('c');
  c.join();
  c.socket.emit('disconnect');
  t.mock.timers.tick(8000);
  assert.equal(tables.length, 0);
  b.join();
  t.mock.timers.tick(7999);
  assert.equal(tables.length, 0);
  t.mock.timers.tick(1);
  assert.deepEqual(tables[0].getPlayerIds(), ['a', 'b']);
  assert.ok(tables[0].isGameInProgress());
  assert.equal(tables[0].getState().publicMatch, true);
  assert.throws(() => rooms.joinRoom(tables[0].code, 'c', 'C'), /Quick Match/);
  assert.throws(() => tables[0].endGame('a'), /new table/);
});

test('four people deal immediately, family seats are never pulled into the public game', t => {
  const { ticket, rooms, tables } = setup(t);
  const family = ticket('family');
  family.join();
  const privateRoom = rooms.createRoom('family', 'Mai');
  assert.ok(family.join().error);
  for (const id of ['a', 'b', 'c', 'd']) assert.ok(ticket(id).join().success);
  assert.equal(tables.length, 1);
  assert.equal(rooms.getRoomForPlayer('family'), privateRoom);
  const room = tables[0];
  assert.equal(room.getPlayerCount(), 4);
  const cards = room.getPlayerIds().flatMap(id => room.getGameStateForPlayer(id)!.myHand.map(c => c.id));
  assert.equal(new Set(cards).size, 52);
  assert.ok(ticket('a').join().error);
  rooms.handlePlayerDisconnect('a');
  assert.equal(rooms.handlePlayerReconnect('a'), room);
  t.mock.timers.tick(8000);
  assert.equal(tables.length, 1);
});
