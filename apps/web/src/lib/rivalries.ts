import type { Difficulty, Style } from '@tienlen/engine';
import type { ClientGameState } from '@tienlen/shared';

export const levels = { relaxed: 'Relaxed', classic: 'Classic', expert: 'Expert' } satisfies Record<Difficulty, string>;

interface Rival {
  name: string;
  style: Style;
  tell: string;
  quip: string;
}

const rivals: Rival[] = [
  { name: 'Minh', style: 'bold', tell: 'Goes big early.', quip: 'Catch me!' },
  { name: 'Linh', style: 'careful', tell: 'Saves a surprise.', quip: 'Patience.' },
  { name: 'Duc', style: 'balanced', tell: 'Keeps pairs together.', quip: 'My turn!' },
  { name: 'Hoa', style: 'bold', tell: 'Loves a big reply.', quip: 'Top that!' },
  { name: 'Tuan', style: 'careful', tell: 'Holds onto bombs.', quip: 'Just so.' },
  { name: 'Mai', style: 'balanced', tell: 'Leads with long runs.', quip: 'Gotcha!' },
  { name: 'Nam', style: 'bold', tell: 'Pushes the pace.', quip: 'Too fast!' },
];

export function rivalFor(name: string) {
  return rivals.find(rival => rival.name === name);
}

// Offer each play style once before repeating a style at the same table.
export function drawRivals(count: number, previous: string[] = [], random = Math.random): string[] {
  const choices = rivals.slice();
  const drawn: Rival[] = [];
  const styles = new Set<Style>();
  while (drawn.length < count && choices.length) {
    const distinct = choices.filter(rival => !styles.has(rival.style));
    const pool = distinct.length ? distinct : choices;
    const fresh = pool.filter(rival => !previous.includes(rival.name));
    const choicesForSeat = fresh.length ? fresh : pool;
    const next = choicesForSeat[Math.floor(random() * choicesForSeat.length)];
    drawn.push(next);
    styles.add(next.style);
    choices.splice(choices.indexOf(next), 1);
  }
  return drawn.map(rival => rival.name);
}

export interface Series {
  games: number;
  wins: Record<string, number>;
  streak: number;
  winner?: string;
  brokenStreak?: { playerId: string; length: number };
  lastMatchId?: string;
}

export function newSeries(): Series {
  return { games: 0, wins: {}, streak: 0 };
}

export function scoreGame(series: Series, state: ClientGameState): Series {
  const winner = state.finishOrder[0];
  if (state.phase !== 'gameEnd' || !winner || !state.matchId || state.matchId === series.lastMatchId) {
    return series;
  }
  const repeat = series.winner === winner;
  return {
    games: series.games + 1,
    wins: { ...series.wins, [winner]: (series.wins[winner] ?? 0) + 1 },
    streak: repeat ? series.streak + 1 : 1,
    brokenStreak: !repeat && series.winner && series.streak > 1
      ? { playerId: series.winner, length: series.streak } : undefined,
    winner,
    lastMatchId: state.matchId,
  };
}
