'use client';

import { useEffect } from 'react';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import type { ClientGameState } from '@tienlen/shared';
import { creditMatch, equip, newCollection, type Collection, type EquipChoice } from '../lib/collection';

const key = 'tien-len:collection:v1';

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
  const profile = {
    ...empty, games, wins: Math.min(games, count(data.wins)), xp: count(data.xp),
    dailyGames: data.date === today ? Math.min(games, count(data.dailyGames)) : 0,
    recent: Array.isArray(data.recent) ? data.recent.filter(id => typeof id === 'string').slice(0, 64) : [],
  };
  return data.equipped ? equip(profile, data.equipped) : profile;
}

export function createCollectionStore(
  storage: () => Pick<Storage, 'getItem' | 'setItem'>,
  today = () => localDay(new Date()),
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
    if (profile.date !== date) store.setState({ profile: { ...profile, dailyGames: 0, date } });
  }

  function update(change: (profile: Collection) => Collection) {
    // Load the latest totals before applying a result from another tab.
    refresh();
    const current = store.getState();
    const profile = change(current.profile);
    if (profile === current.profile) return;
    let saved = current.saved;
    if (saved) {
      try {
        // The results banner is temporary. Never restore messages from storage.
        const raw = JSON.stringify({ ...profile, reward: undefined });
        storage().setItem(key, raw);
        lastRead = raw;
      } catch {
        saved = false;
      }
    }
    store.setState({ profile, saved });
  }

  return {
    store, refresh,
    equip: ({ category, id }: EquipChoice) =>
      update(profile => equip(profile, { ...profile.equipped, [category]: id })),
    finish: (state: ClientGameState) => update(profile => creditMatch(profile, state)),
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
