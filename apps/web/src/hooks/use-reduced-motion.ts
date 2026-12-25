'use client';

import { useSyncExternalStore } from 'react';

const motionQuery = '(prefers-reduced-motion: no-preference)';

function subscribe(update: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener('change', update);
  return () => media.removeEventListener('change', update);
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, () => !window.matchMedia(motionQuery).matches, () => true);
}
