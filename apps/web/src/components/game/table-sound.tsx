'use client';

import { useSyncExternalStore } from 'react';
import { playSound, setSoundEnabled, soundEnabled, subscribeSound, unlockSound } from '../../lib/sounds';
import { vibrateCard } from '../../lib/card-vibration';

export function selectionFeedback() {
  vibrateCard('select');
  // A swipe can finish on pointerup before the first click unlocks audio.
  void unlockSound().then(() => playSound('card-select'));
}

export function SoundSwitch() {
  const enabled = useSyncExternalStore(subscribeSound, soundEnabled, () => true);
  return (
    <button type="button" role="switch" aria-label="Game sounds" aria-checked={enabled}
      className="panel-trigger" onClick={() => setSoundEnabled(!enabled)}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" />
        {enabled ? <path d="M16 9q3 3 0 6M19 5q6 7 0 14" /> : <path d="m16 10 5 5m0-5-5 5" />}
      </svg>
    </button>
  );
}
