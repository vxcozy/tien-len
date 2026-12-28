'use client';

import { useEffect } from 'react';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import type { TableReaction } from '@tienlen/shared';
import type { Profile } from '../lib/collection';
import { collection } from './collection-store';

type Progress = Pick<Profile, 'games' | 'wins' | 'xp'>;
type Style = { id: string; name: string; stat: keyof Progress; goal: number };
type Pack = Style & { stickers: readonly TableReaction['kind'][] };

// The three original reactions stay in every pack. Only the second row changes.
export const packs = [
  { id: 'tide', name: 'Tide pool', stat: 'games', goal: 0, stickers: ['wave', 'wow', 'nice'] },
  { id: 'reef', name: 'Coral reef', stat: 'games', goal: 3, stickers: ['oops', 'thanks', 'thinking'] },
  { id: 'feast', name: 'Festival', stat: 'wins', goal: 2, stickers: ['fire', 'cheers', 'gg'] },
] as const satisfies readonly Pack[];

export const victories = [
  { id: 'none', name: 'No extra effect', stat: 'games', goal: 0 },
  { id: 'lanterns', name: 'Sky lanterns', stat: 'games', goal: 1 },
  { id: 'lotus', name: 'Lotus bloom', stat: 'xp', goal: 100 },
  { id: 'koi', name: 'Golden koi', stat: 'wins', goal: 5 },
] as const satisfies readonly Style[];

export type VictoryId = typeof victories[number]['id'];
export function unlocked(style: Style, progress: Progress) {
  return progress[style.stat] >= style.goal;
}

type Category = 'pack' | 'victory';
const keys = {
  pack: 'tien-len:style:pack:v1', victory: 'tien-len:style:victory:v1', muted: 'tien-len:reactions:muted:v1',
};

// Keep independent preferences out of the collection record. Recheck each
// selection against live progress, including when another tab clears it.
export function createStyleStore(storage: () => Pick<Storage, 'getItem' | 'setItem'>) {
  const store = createStore(() => ({
    pack: '', victory: '', muted: false, saved: true,
  }));

  function refresh() {
    if (!store.getState().saved) return;
    try {
      const local = storage();
      store.setState({
        pack: local.getItem(keys.pack) ?? '',
        victory: local.getItem(keys.victory) ?? '',
        muted: local.getItem(keys.muted) === 'true',
      });
    } catch {
      store.setState({ saved: false });
    }
  }

  function write(key: keyof typeof keys, value: string | boolean) {
    let { saved } = store.getState();
    if (saved) {
      try {
        storage().setItem(keys[key], String(value));
      } catch {
        saved = false;
      }
    }
    store.setState({ [key]: value, saved });
  }

  function equip(category: Category, id: string, progress: Progress) {
    const items: readonly Style[] = category === 'pack' ? packs : victories;
    if (items.some(item => item.id === id && unlocked(item, progress))) write(category, id);
  }

  return { store, refresh, equip, mute: (value: boolean) => write('muted', value) };
}

export const locker = createStyleStore(() => window.localStorage);

export function equippedStyles(progress: Progress, choice: { pack: string; victory: string }) {
  return {
    pack: packs.find(item => item.id === choice.pack && unlocked(item, progress)) ?? packs[0],
    victory: victories.find(item => item.id === choice.victory && unlocked(item, progress)) ?? victories[0],
  };
}

export function useStyleLocker() {
  // The collection page and game screen already refresh this profile.
  const profile = useStore(collection.store, state => state.profile);
  const choice = useStore(locker.store);
  useEffect(() => {
    locker.refresh();
    window.addEventListener('storage', locker.refresh);
    return () => window.removeEventListener('storage', locker.refresh);
  }, []);
  return { ...equippedStyles(profile, choice), profile, muted: choice.muted, saved: choice.saved };
}
