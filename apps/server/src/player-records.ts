import { DatabaseSync } from 'node:sqlite';
import type { PlayerRecord } from '@tienlen/shared';
import type { Room } from './rooms/room.js';

type Result = ReturnType<Room['publicResult']>;

// The room and its clocks live on one game server. Persist only public
// outcomes and totals, never players' hands, tokens or family-room names.
export class PlayerRecords {
  private db: DatabaseSync;

  constructor(path: string) {
    this.db = new DatabaseSync(path);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS players (
        id TEXT PRIMARY KEY, nickname TEXT NOT NULL, games INTEGER DEFAULT 0,
        wins INTEGER DEFAULT 0, streak INTEGER DEFAULT 0, best INTEGER DEFAULT 0,
        chops INTEGER DEFAULT 0, biggest INTEGER DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS results (match TEXT PRIMARY KEY);
    `);
  }

  read(id: string): PlayerRecord {
    const row = this.db.prepare('SELECT nickname, games, wins, streak, best, chops, biggest FROM players WHERE id = ?').get(id);
    return {
      nickname: String(row?.nickname ?? ''), games: Number(row?.games ?? 0), wins: Number(row?.wins ?? 0),
      streak: Number(row?.streak ?? 0), best: Number(row?.best ?? 0), chops: Number(row?.chops ?? 0),
      biggest: Number(row?.biggest ?? 0),
    };
  }

  private transaction<T>(run: () => T) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = run();
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  settle({ matchId, seats, played }: Result) {
    return this.transaction(() => {
      const fresh = this.db.prepare('INSERT OR IGNORE INTO results (match) VALUES (?)').run(matchId).changes;
      if (fresh) {
        for (const seat of seats) {
          if (!played && !seat.forfeited) continue;
          const { id, nickname, won, chops, biggest } = seat;
          this.db.prepare('INSERT OR IGNORE INTO players (id, nickname) VALUES (?, ?)').run(id, nickname);
          this.db.prepare(`
            UPDATE players SET nickname = ?, games = games + 1, wins = wins + ?,
              streak = (streak + 1) * ?, best = max(best, (streak + 1) * ?),
              chops = chops + ?, biggest = max(biggest, ?)
            WHERE id = ?
          `).run(nickname, +won, +won, +won, chops, biggest, id);
        }
      }
      return new Map(seats.map(({ id }) => [id, this.read(id)]));
    });
  }

  close() { this.db.close(); }
}
