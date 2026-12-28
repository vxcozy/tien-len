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
