import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PlayerRecords } from '../player-records.js';
import { RoomManager } from '../rooms/room-manager.js';

const seats = ['a', 'b'].map((id, i) => ({
  id, nickname: 'Player ' + id, won: i === 0, chops: 1, biggest: i ? 0 : 9, forfeited: false,
}));

test('daily gold is shared across tabs and a game pays only once', t => {
  let date = new Date('2026-12-01T23:59:59Z');
  const records = new PlayerRecords(':memory:', () => date);
  t.after(() => records.close());
  assert.equal(records.read('a').gold, 300);
  assert.equal(records.claim('a').gold, 400);
  assert.equal(records.claim('a').gold, 400);
  assert.equal(records.read('a').canClaim, false);
  const game = { matchId: 'gold', played: true, seats };
  assert.equal(records.settle(game).get('a')?.goldChange, 30);
  records.settle(game);
  assert.equal(records.read('a').gold, 430);
  assert.equal(records.read('b').gold, 310);
  date = new Date('2026-12-02T00:00:00Z');
  assert.ok(records.read('a').canClaim);
  assert.equal(records.claim('a').gold, 530);
  assert.equal(records.claim('b').gold, 410);
});

test('public records persist, pay once and keep best streak through losses', t => {
  const dir = mkdtempSync(join(tmpdir(), 'records-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'records.sqlite');
  const records = new PlayerRecords(path);
  const result = { matchId: 'first', seats, played: true };
  records.settle(result);
  records.settle(result);
  records.settle({ ...result, matchId: 'second' });
  records.close();
  const next = new PlayerRecords(path);
  t.after(() => next.close());
  next.settle({ ...result, matchId: 'third', seats: seats.map(s => ({ ...s, won: !s.won, biggest: 0 })) });
  const a = next.read('a');
  assert.deepEqual([a.games, a.wins, a.streak, a.best, a.chops, a.biggest], [3, 2, 0, 2, 3, 9]);
  assert.equal(next.read('b').streak, 1);
});

test('the ladder is public, hides IDs, clamps losses, and keeps badges after UTC rollover', t => {
  let now = new Date('2026-12-31T23:59:59Z');
  const records = new PlayerRecords(':memory:', () => now);
  t.after(() => records.close());
  const result = records.settle({ matchId: 'ranked', seats, played: true });
  assert.equal(result.get('a')?.season.change, 12);
  assert.equal(result.get('b')?.season.change, 0);
  assert.equal(records.read('b').season.place, 2);
  assert.deepEqual({ ...records.leaderboard('a')[0] }, { nickname: 'Player a', place: 1, points: 12, wins: 1, me: true });
  records.settle({ matchId: 'left', played: false, seats: [{ ...seats[0], won: false, forfeited: true }, { ...seats[1], won: true }] });
  assert.equal(records.read('a').season.points, 0);
  assert.equal(records.read('b').season.place, 1);
  now = new Date('2027-01-01T00:00:00Z');
  assert.equal(records.read('a').season.pastBest, 12);
  assert.equal(records.read('a').season.place, undefined);
  assert.equal(records.leaderboard('b').length, 0);
  assert.equal(records.read('a').wins, 1);
});

test('a timed final card records the opposing hand size before settlement', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const records = new PlayerRecords(':memory:');
  const rooms = new RoomManager(undefined, undefined, room => records.settle(room.publicResult()));
  t.after(() => { rooms.destroy(); records.close(); });
  const room = rooms.startPublicTable(seats.map(s => ({ id: s.id, name: s.nickname })));
  const state = room.getGameStateForPlayer('a')!;
  const leader = state.players[state.currentPlayerIndex].id;
  const rival = leader === 'a' ? 'b' : 'a';
  for (const card of room.getGameStateForPlayer(leader)!.myHand.slice(0, -1)) {
    room.playCards(leader, [card.id]);
    room.pass(rival);
  }
  t.mock.timers.tick(15_000);
  assert.equal(records.read(leader).wins, 1);
  assert.equal(records.read(leader).biggest, 13);
});

test('a higher two that clears the trick after a finish is not a chop', t => {
  // Leave the deck in suit order, one full suit per seat.
  t.mock.method(Math, 'random', () => 0.999);
  const records = new PlayerRecords(':memory:');
  const rooms = new RoomManager(undefined, undefined, room => records.settle(room.publicResult()));
  t.after(() => { rooms.destroy(); records.close(); });
  const room = rooms.startPublicTable(['a', 'b', 'c'].map(id => ({ id, name: id })));
  for (const card of room.getGameStateForPlayer('a')!.myHand) {
    room.playCards('a', [card.id]);
    room.pass('b');
    if (card.id !== '2s') room.pass('c');
  }
  room.playCards('c', ['2d']);
  assert.equal(room.getGameStateForPlayer('c')?.currentCombination, null);
  rooms.removePlayerFromCurrentRoom('b');
  assert.equal(records.read('c').games, 1);
  assert.equal(records.read('c').chops, 0);
});

test('only private snapshots show personal results, walkovers never earn wins', t => {
  const records = new PlayerRecords(':memory:');
  const rooms = new RoomManager(undefined, undefined, room => records.settle(room.publicResult()));
  t.after(() => { rooms.destroy(); records.close(); });
  const table = () => rooms.startPublicTable(seats.map(s => ({ ...s, name: s.nickname })));
  const room = table();
  const first = room.getGameStateForPlayer('a')!;
  const leader = first.players[first.currentPlayerIndex].id;
  const rival = leader === 'a' ? 'b' : 'a';
  assert.equal(first.publicRecord, undefined);
  for (const card of room.getGameStateForPlayer(leader)!.myHand) {
    room.playCards(leader, [card.id]);
    if (!room.isGameOver()) room.pass(rival);
  }
  assert.equal(room.getGameStateForPlayer(leader)?.publicRecord?.biggest, 13);
  assert.equal(room.getGameStateForPlayer(rival)?.publicRecord?.wins, 0);
  rooms.removePlayerFromCurrentRoom(leader);
  rooms.removePlayerFromCurrentRoom(rival);
  table();
  rooms.removePlayerFromCurrentRoom(leader);
  assert.equal(records.read(rival).games, 1);
  assert.equal(records.read(leader).games, 2);
  assert.equal(records.read(leader).streak, 0);
});
