import type { ClientGameState } from '@tienlen/shared';
import type { Keepsake } from './keepsakes';
import { routeBonus, stopCount, type AdventureStop } from './adventure';
import { advanceGoals, prizes, type Progress } from './challenges';

export type ThemeId = 'harbor' | 'blossom' | 'bamboo' | 'market' | 'moonlit';
export type BackId = 'ruby' | 'sakura' | 'jade' | 'moon' | 'moonlit' | typeof prizes[number]['id'];
export type PortraitId = 'pig' | 'cat' | 'panda' | 'fox' | 'rabbit' | 'seal' | 'otter' | 'puppy' | 'flower-pig';
export type Loadout = { theme: ThemeId; back: BackId; portrait: PortraitId };
export type Category = keyof Loadout;
export type EquipChoice = { category: Category; id: Loadout[Category] };

export interface Profile {
  games: number;
  wins: number;
  xp: number;
  dailyGames: number;
  adventurePlaces: number[];
  keepsakes: Keepsake[];
  date: string;
  lanterns: number;
  moonlitGift: boolean;
  progress: Progress;
  equipped: Loadout;
}

export function levelFor(xp: number) {
  return 1 + Math.floor(xp / 100);
}

function item<T extends string>(id: T, name: string, stat: 'games' | 'wins' | 'xp' = 'games', count = 0) {
  const unit = count === 1 ? 'game' : 'games';
  const goal = count === 0 ? 'Available' : stat === 'xp' ? `Reach ${count} XP`
    : `${stat === 'wins' ? 'Win' : 'Finish'} ${count} ${unit}`;
  return { id, name, goal, unlocked: (profile: Profile) => profile[stat] >= count };
}

function giftItem(name: string) {
  return {
    id: 'moonlit' as const, name, goal: 'Open the gift on Home',
    unlocked: (profile: Profile) => profile.moonlitGift,
  };
}

export const catalog = {
  theme: [
    item('harbor', 'Lantern Harbor'), item('bamboo', 'Bamboo Garden'),
    item('market', 'Midnight Market', 'xp', 100), item('blossom', 'Cherry Blossom', 'wins', 5),
    giftItem('Moonlit Harbor'),
  ],
  back: [
    item('ruby', 'Ruby Diamond'), item('jade', 'Jade Bamboo'),
    item('moon', 'Moonlight', 'games', 2), item('sakura', 'Sakura', 'wins', 3),
    ...prizes.map(({ id, name, cost }) => ({
      id, name, goal: `Earn ${cost} ${cost === 1 ? 'lantern' : 'lanterns'}`,
      unlocked: (profile: Profile) => profile.lanterns >= cost,
    })),
    giftItem('Twin Moons'),
  ],
  portrait: [
    item('pig', 'Lucky Pig'), item('cat', 'Calico Cat'), item('panda', 'Panda', 'games', 1),
    item('fox', 'Fox', 'wins', 1), item('rabbit', 'Rabbit', 'games', 3),
    item('seal', 'Seal', 'xp', 150), item('otter', 'Otter', 'games', 7),
    item('puppy', 'Puppy', 'games', 10), item('flower-pig', 'Flower Crown Pig', 'wins', 5),
  ],
} as const;

export const categories = Object.keys(catalog) as Category[];
export const starter: Loadout = { theme: 'harbor', back: 'ruby', portrait: 'pig' };

export function isUnlocked(profile: Profile, category: Category, id: string) {
  return catalog[category].some(entry => entry.id === id && entry.unlocked(profile));
}

export interface Reward {
  matchId: string;
  xp: number;
  dailyBonus: boolean;
  adventureBonus?: boolean;
  challenges: string[];
  newLevel: boolean;
  unlocks: string[];
}

export interface Collection extends Profile {
  recent: string[];
  reward?: Reward;
}

export function newCollection(date: string): Collection {
  return { equipped: { ...starter }, games: 0, wins: 0, xp: 0, date, dailyGames: 0,
    adventurePlaces: [], keepsakes: [], lanterns: 0, moonlitGift: false, progress: {}, recent: [] };
}

export function openMoonlitGift(profile: Collection): Collection {
  return profile.moonlitGift ? profile : { ...profile, moonlitGift: true };
}

export function equip(profile: Collection, choice: Loadout): Collection {
  if (!categories.every(key => isUnlocked(profile, key, choice[key]))) return profile;
  return { ...profile, equipped: { theme: choice.theme, back: choice.back, portrait: choice.portrait } };
}

export function creditMatch(profile: Collection, game: ClientGameState, stop?: AdventureStop): Collection {
  const { matchId, phase, finishOrder, myPlayerId, players } = game;
  // A walkover where nobody emptied their hand is not a played game.
  if (!matchId || phase !== 'gameEnd' || profile.recent.includes(matchId) ||
      (!game.settings.stake && !finishOrder.includes(myPlayerId)) || !players.some(player => player.handSize === 0)) return profile;

  // The last remaining player still holds cards. A forfeited seat does too,
  // but is inactive even though the engine lists it in the final standings.
  const me = players.find(player => player.id === myPlayerId);
  if (!me || (!me.isActive && me.handSize > 0)) return profile;

  const adventurePlaces = [...profile.adventurePlaces];
  if (stop) {
    const { date, index } = stop;
    if (date !== profile.date || index > adventurePlaces.length || index >= stopCount) return profile;
    const place = finishOrder.indexOf(myPlayerId) + 1;
    // Replaying the same deal can improve a finish, but never pays twice.
    if (index < adventurePlaces.length) {
      if (adventurePlaces[index] <= place) return profile;
      adventurePlaces[index] = place;
      return { ...profile, adventurePlaces };
    }
    adventurePlaces.push(place);
  }

  const adventureBonus = !!stop && adventurePlaces.length === stopCount;
  const won = finishOrder[0] === myPlayerId;
  const dailyBonus = profile.dailyGames === 1;
  const xp = 20 + (won ? 20 : 0) + (dailyBonus ? 20 : 0) + (adventureBonus ? routeBonus : 0);
  const { progress, earned } = advanceGoals(profile, game);
  const next: Collection = {
    ...profile, adventurePlaces, games: profile.games + 1, wins: profile.wins + Number(won),
    xp: profile.xp + xp, dailyGames: profile.dailyGames + 1,
    progress, lanterns: profile.lanterns + earned.length,
    // Multiple clients can receive the same final snapshot. Bound the local history.
    recent: [matchId, ...profile.recent.slice(0, 63)],
  };
  const unlocks = categories.flatMap(key => catalog[key]
    .filter(entry => !entry.unlocked(profile) && entry.unlocked(next))
    .map(entry => entry.name));
  next.reward = { matchId, xp, dailyBonus, adventureBonus, challenges: earned,
    newLevel: levelFor(next.xp) > levelFor(profile.xp), unlocks };
  return next;
}
