'use client';

import { useEffect } from 'react';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import type { ClientGameState } from '@tienlen/shared';
import { albumLimit, readAlbum, type Keepsake } from '../lib/keepsakes';
import { savedPlaces, type AdventureStop } from '../lib/adventure';
import { dailyGoals, type Progress } from '../lib/challenges';
import { creditMatch, equip, newCollection, openMoonlitGift, type Collection, type EquipChoice } from '../lib/collection';

const key = 'tien-len:collection:v1';
type RequestLock = (name: string, write: () => void) => Promise<void>;

export function localDay(now: Date) {
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-');
}

function readProfile(raw: string | null, today: string): Collection {
  const empty = newCollection(today);
  if (!raw) return empty;
  let data: Partial<Collection>;
  try {
    data = JSON.parse(raw);
  } catch {
    return empty;
  }
  if (!data || typeof data !== 'object') return empty;
  const count = (n?: number) => n !== undefined && Number.isSafeInteger(n) && n >= 0 ? n : 0;
  const games = count(data.games);
  const dailyGames = data.date === today ? Math.min(games, count(data.dailyGames)) : 0;
  const progress: Progress = {};
  if (data.progress && dailyGames > 0) {
    for (const goal of dailyGoals({ date: today, progress: data.progress })) {
      progress[goal.id] = goal.progress;
    }
  }
  const profile = {
    ...empty, games, wins: Math.min(games, count(data.wins)), xp: count(data.xp),
    progress, lanterns: Math.min(games * 3, count(data.lanterns)),
    moonlitGift: data.moonlitGift === true,
    keepsakes: readAlbum(data.keepsakes),
    dailyGames,
    adventurePlaces: data.date === today ? savedPlaces(data.adventurePlaces).slice(0, dailyGames) : [],
    recent: Array.isArray(data.recent) ? data.recent.filter(id => typeof id === 'string').slice(0, 64) : [],
  };
  return data.equipped ? equip(profile, data.equipped) : profile;
}

export function createCollectionStore(
  storage: () => Pick<Storage, 'getItem' | 'setItem'>,
  today = () => localDay(new Date()),
  requestLock: RequestLock = (name, write) => navigator.locks.request(name, write),
) {
  const store = createStore(() => ({ profile: newCollection(''), saved: true }));
  let lastRead: string | null | undefined;

  function refresh() {
    const { profile, saved } = store.getState();
    const date = today();
    if (saved) {
      try {
        const raw = storage().getItem(key);
        if (raw !== lastRead) {
          const next = readProfile(raw, date);
          // Keep this tab's banner only while the shared profile still credits its match.
          if (profile.reward && next.recent.includes(profile.reward.matchId)) {
            next.reward = profile.reward;
          }
          lastRead = raw;
          store.setState({ profile: next });
          return;
        }
      } catch {
        store.setState({ saved: false });
      }
    }
    if (profile.date !== date) {
      store.setState({ profile: { ...profile, dailyGames: 0, adventurePlaces: [], progress: {}, date } });
    }
  }

  function commit(change: (profile: Collection) => Collection) {
    refresh();
    const current = store.getState();
    const profile = change(current.profile);
    if (profile === current.profile) return;
    let saved = current.saved;
    if (saved) {
      try {
        // The results banner is temporary.
        const raw = JSON.stringify({ ...profile, reward: undefined });
        storage().setItem(key, raw);
        lastRead = raw;
      } catch {
        saved = false;
      }
    }
    store.setState({ profile, saved });
  }

  async function update(change: (profile: Collection) => Collection) {
    if (!store.getState().saved) return commit(change);
    // Finish and equip write the same record. Read it only after taking the
    // exclusive lock so a queued tab sees every preceding change.
    let acquired = false;
    try {
      await requestLock(key, () => {
        acquired = true;
        commit(change);
      });
    } catch (error) {
      if (acquired) throw error;
      // If locking is unavailable, keep the saved progress and play in memory.
      refresh();
      store.setState({ saved: false });
      commit(change);
    }
  }

  return {
    store, refresh,
    keep: (card: Keepsake) => update(profile => {
      if (profile.keepsakes.length >= albumLimit ||
          profile.keepsakes.some(item => item.matchId === card.matchId)) return profile;
      return { ...profile, keepsakes: [card, ...profile.keepsakes] };
    }),
    removeKeepsake: (matchId: string) => update(profile => ({
      ...profile, keepsakes: profile.keepsakes.filter(item => item.matchId !== matchId),
    })),
    openGift: () => update(openMoonlitGift),
    equipGift: () => update(profile => equip(openMoonlitGift(profile), {
      ...profile.equipped, theme: 'moonlit', back: 'moonlit',
    })),
    equip: ({ category, id }: EquipChoice) =>
      update(profile => equip(profile, { ...profile.equipped, [category]: id })),
    finish: (state: ClientGameState, stop?: AdventureStop) => update(profile => creditMatch(profile, state, stop)),
  };
}

export const collection = createCollectionStore(() => window.localStorage);

export function useCollection() {
  const view = useStore(collection.store);
  useEffect(() => {
    const { refresh } = collection;
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('focus', refresh);
    let timer: number;
    function nextDay() {
      const midnight = new Date();
      midnight.setHours(24, 0, 0, 0);
      timer = window.setTimeout(() => { refresh(); nextDay(); }, midnight.getTime() - Date.now());
    }
    nextDay();
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  return view;
}
