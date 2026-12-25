import type { ClientGameState, PlayStats } from '@tienlen/shared';

export const prizes = [
  { id: 'lotus', name: 'Lotus Light', cost: 1 },
  { id: 'koi', name: 'River Koi', cost: 4 },
  { id: 'dragon', name: 'Golden Dragon', cost: 9 },
] as const;

type Goal = { label: string; target: number };

const goals = {
  cards: { label: 'Play 8 cards', target: 8 },
  red: { label: 'Play 4 red cards', target: 4 },
  black: { label: 'Play 4 black cards', target: 4 },
  pairs: { label: 'Play a pair', target: 1 },
  straights: { label: 'Play a straight', target: 1 },
  twos: { label: 'Play a 2', target: 1 },
  groups: { label: 'Make 2 multi-card plays', target: 2 },
  wins: { label: 'Win a game', target: 1 },
  empty: { label: 'Empty your hand twice', target: 2 },
  topTwo: { label: 'Finish in the top 2 twice', target: 2 },
} satisfies Record<keyof PlayStats | 'wins' | 'empty' | 'topTwo', Goal>;

export type GoalId = keyof typeof goals;
export type Progress = Partial<Record<GoalId, number>>;

// Rotate one card goal, one combination or rank goal, and one placement goal.
const cardGoals: GoalId[] = ['cards', 'red', 'black'];
const playGoals: GoalId[] = ['pairs', 'twos', 'straights', 'groups'];
const finishGoals: GoalId[] = ['topTwo', 'empty', 'wins'];

function goalsOn(date: string): GoalId[] {
  if (!date) return [];
  const [year, month, day] = date.split('-').map(Number);
  // A calendar ordinal avoids 23/25-hour days around daylight saving changes.
  const ordinal = Date.UTC(year, month - 1, day) / 86400000;
  if (!Number.isFinite(ordinal)) return [];
  // Shift the finish goal after every cycle of card/play combinations.
  const cycle = cardGoals.length * playGoals.length;
  const pick = (slot: GoalId[], index: number) => slot[((index % slot.length) + slot.length) % slot.length];
  return [pick(cardGoals, ordinal), pick(playGoals, ordinal), pick(finishGoals, ordinal + Math.floor(ordinal / cycle))];
}

export function dailyGoals({ date, progress }: { date: string; progress: Progress }) {
  return goalsOn(date).map(id => {
    const goal = goals[id];
    const value = progress[id] ?? 0;
    return { id, ...goal, progress: Number.isSafeInteger(value) ? Math.max(0, Math.min(goal.target, value)) : 0 };
  });
}

export function matchProgress(game: ClientGameState): Progress {
  const place = game.finishOrder.indexOf(game.myPlayerId);
  return {
    ...game.myPlayStats,
    wins: Number(place === 0),
    topTwo: Number(place >= 0 && place < 2),
    empty: Number(game.myHand.length === 0),
  };
}

export function advanceGoals(today: { date: string; progress: Progress }, game: ClientGameState) {
  const earned: string[] = [];
  const progress: Progress = {};
  const counts = matchProgress(game);
  for (const goal of dailyGoals(today)) {
    const next = Math.min(goal.target, goal.progress + (counts[goal.id] ?? 0));
    progress[goal.id] = next;
    if (goal.progress < goal.target && next === goal.target) earned.push(goal.label);
  }
  return { progress, earned };
}
