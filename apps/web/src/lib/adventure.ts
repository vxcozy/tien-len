import type { Difficulty } from '@tienlen/engine';
import type { BackId, ThemeId } from './collection';
import { drawRivals } from './rivalries';

const stages = [
  { difficulty: 'relaxed', themes: ['harbor', 'bamboo'] },
  { difficulty: 'classic', themes: ['blossom', 'market'] },
  { difficulty: 'expert', themes: ['moonlit'] },
] as const;

const backs: Record<ThemeId, BackId> = {
  harbor: 'ruby', bamboo: 'jade', blossom: 'sakura', market: 'moon', moonlit: 'moonlit',
};

export const stopCount = stages.length;
export const routeBonus = 40;

export interface AdventureStop {
  date: string;
  index: number;
  difficulty: Difficulty;
  theme: ThemeId;
  back: BackId;
  rivals: string[];
  seed: number;
}

// Park–Miller stream scoped to one deal. UI effects and AI pauses consume
// Math.random independently, so a replay always has the same hands.
export function dailyDraw(seed: number) {
  let value = seed;
  return () => {
    value = value * 48271 % 2147483647;
    return value / 2147483647;
  };
}

export function adventureRoute(date: string): AdventureStop[] {
  if (!date) return [];
  const [year, month, day] = date.split('-').map(Number);
  const ordinal = Date.UTC(year, month - 1, day) / 86400000;
  if (!Number.isInteger(ordinal)) return [];
  const random = dailyDraw(100000001 + ordinal);
  random(); // Mix nearby calendar days before picking the first landscape.
  let previous: string[] = [];
  return stages.map(({ difficulty, themes }, index) => {
    const theme = themes[Math.floor(random() * themes.length)];
    const rivals = drawRivals(index + 1, previous, random);
    previous = rivals;
    return { date, index, difficulty, theme, back: backs[theme], rivals, seed: 1 + Math.floor(random() * 2147483646) };
  });
}

// Restore only a valid prefix. Each successive table has one more opponent.
export function savedPlaces(raw: unknown): number[] {
  const places: number[] = [];
  if (!Array.isArray(raw)) return places;
  for (const place of raw.slice(0, stopCount)) {
    if (!Number.isInteger(place) || place < 1 || place > places.length + 2) break;
    places.push(place);
  }
  return places;
}
