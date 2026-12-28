import { DatabaseSync } from 'node:sqlite';
import { stakes, type PlayerRecord, type Stake } from '@tienlen/shared';
import type { Room } from './rooms/room.js';

type Result = ReturnType<Room['publicResult']>;

// The room and its clocks live on one game server. Persist only public
// outcomes and totals, never players' hands, tokens or family-room names.
export class PlayerRecords {
  private db: DatabaseSync;

  constructor(path: string, private now = () => new Date()) {
    this.db = new DatabaseSync(path);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS players (
        id TEXT PRIMARY KEY, nickname TEXT NOT NULL, games INTEGER DEFAULT 0,
        wins INTEGER DEFAULT 0, streak INTEGER DEFAULT 0, best INTEGER DEFAULT 0,
        chops INTEGER DEFAULT 0, biggest INTEGER DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS seasons (
        month TEXT NOT NULL, id TEXT NOT NULL, nickname TEXT NOT NULL, points INTEGER NOT NULL,
        peak INTEGER NOT NULL, wins INTEGER NOT NULL, PRIMARY KEY (month, id)
      );
      CREATE INDEX IF NOT EXISTS leaders ON seasons (month, points DESC, wins DESC, id);
      CREATE TABLE IF NOT EXISTS wallets (
        id TEXT PRIMARY KEY, gold INTEGER NOT NULL CHECK(gold >= 0), claimed TEXT
      );
      CREATE TABLE IF NOT EXISTS entries (
        match TEXT NOT NULL, id TEXT NOT NULL, stake INTEGER NOT NULL, PRIMARY KEY(match, id)
      );
      CREATE TABLE IF NOT EXISTS results (match TEXT PRIMARY KEY);
    `);
    // Rooms are in memory. On process restart every unsettled table was
    // interrupted, so refund all its seats before admitting new players.
    this.transaction(() => {
      this.db.exec(`
        UPDATE wallets SET gold = gold + (SELECT sum(stake) FROM entries WHERE entries.id = wallets.id)
          WHERE id IN (SELECT id FROM entries);
        DELETE FROM entries;
      `);
    });
  }

  reserve(match: string, ids: string[], stake: Stake) {
    if (!stake || !stakes.includes(stake)) throw new Error('Invalid stake');
    this.transaction(() => {
      for (const id of ids) {
        this.db.prepare('INSERT OR IGNORE INTO wallets (id, gold) VALUES (?, 300)').run(id);
        const debit = this.db.prepare('UPDATE wallets SET gold = gold - ? WHERE id = ? AND gold >= ?');
        if (!debit.run(stake, id, stake).changes) throw new Error('Insufficient gold');
        this.db.prepare('INSERT INTO entries VALUES (?, ?, ?)').run(match, id, stake);
      }
    });
  }

  private month() { return this.now().toISOString().slice(0, 7); }

  leaderboard(id: string) {
    // Equal point totals share a place. A stable tiebreaker keeps the top ten in order.
    return this.db.prepare(`
      SELECT nickname, points, wins, id = ? AS me,
        rank() OVER (ORDER BY points DESC) AS place
      FROM seasons WHERE month = ? ORDER BY points DESC, wins DESC, id LIMIT 10
    `).all(id, this.month()).map(row => ({ ...row, me: !!row.me }));
  }

  claim(id: string) {
    return this.transaction(() => {
      const today = this.now().toISOString().slice(0, 10);
      this.db.prepare(`
        INSERT INTO wallets (id, gold, claimed) VALUES (?, 400, ?)
        ON CONFLICT (id) DO UPDATE SET gold = gold + 100, claimed = excluded.claimed
        WHERE claimed IS NULL OR claimed < excluded.claimed
      `).run(id, today);
      return this.read(id);
    });
  }

  read(id: string, month = this.month()): PlayerRecord {
    const wallet = this.db.prepare('SELECT gold, claimed FROM wallets WHERE id = ?').get(id);
    const current = this.db.prepare('SELECT points FROM seasons WHERE id = ? AND month = ?').get(id, month);
    const points = Number(current?.points ?? 0);
    const higher = current && this.db.prepare('SELECT count(*) AS n FROM seasons WHERE month = ? AND points > ?').get(month, points);
    const past = this.db.prepare('SELECT max(peak) AS best FROM seasons WHERE id = ? AND month < ?').get(id, month);
    const row = this.db.prepare('SELECT nickname, games, wins, streak, best, chops, biggest FROM players WHERE id = ?').get(id);
    return {
      gold: Number(wallet?.gold ?? 300),
      canClaim: String(wallet?.claimed ?? '') < this.now().toISOString().slice(0, 10),
      season: { month, points, place: higher ? 1 + Number(higher.n) : undefined,
        pastBest: past?.best == null ? undefined : Number(past.best) },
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

  private rank(seat: Result['seats'][number], month: string, size: number) {
    const { id, nickname, won, forfeited } = seat;
    const before = this.read(id, month).season.points;
    const delta = forfeited ? -12 : won ? 12 * (size - 1) : -6;
    const points = Math.max(0, before + delta);
    this.db.prepare(`
      INSERT INTO seasons (month, id, nickname, points, peak, wins) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT (month, id) DO UPDATE SET nickname = excluded.nickname, points = excluded.points,
        peak = max(peak, excluded.peak), wins = wins + excluded.wins
    `).run(month, id, nickname, points, points, +won);
    return points - before;
  }

  settle({ matchId, seats, played, stake }: Result) {
    return this.transaction(() => {
      const month = this.month();
      const payouts = new Map<string, number>();
      const changes = new Map<string, number>();
      const fresh = this.db.prepare('INSERT OR IGNORE INTO results (match) VALUES (?)').run(matchId).changes;
      if (fresh) {
        for (const seat of seats) {
          const { id, nickname, won, chops, biggest, forfeited } = seat;
          if (stake) {
            const payment = this.db.prepare('DELETE FROM entries WHERE match = ? AND id = ? AND stake = ?');
            if (!payment.run(matchId, id, stake).changes) throw new Error('Missing entry');
            // A walkover returns the remaining player's entry. Quitting
            // cannot transfer gold between accounts without playing a hand.
            const prize = won ? stake * (played ? seats.length : 1) : 0;
            this.db.prepare('UPDATE wallets SET gold = gold + ? WHERE id = ?').run(prize, id);
            payouts.set(id, prize - stake);
          }
          if (!played && !forfeited) continue;
          if (!stake) {
            changes.set(id, this.rank(seat, month, seats.length));
            if (!forfeited) {
              const bonus = won ? 30 : 10;
              this.db.prepare(`
                INSERT INTO wallets (id, gold) VALUES (?, 300 + ?)
                ON CONFLICT (id) DO UPDATE SET gold = gold + ?
              `).run(id, bonus, bonus);
              payouts.set(id, bonus);
            }
          }
          this.db.prepare('INSERT OR IGNORE INTO players (id, nickname) VALUES (?, ?)').run(id, nickname);
          this.db.prepare(`
            UPDATE players SET nickname = ?, games = games + 1, wins = wins + ?,
              streak = (streak + 1) * ?, best = max(best, (streak + 1) * ?),
              chops = chops + ?, biggest = max(biggest, ?)
            WHERE id = ?
          `).run(nickname, +won, +won, +won, chops, biggest, id);
        }
      }
      return new Map(seats.map(({ id }) => {
        const record = this.read(id, month);
        record.goldChange = payouts.get(id);
        record.season.change = changes.get(id);
        return [id, record];
      }));
    });
  }

  close() { this.db.close(); }
}
