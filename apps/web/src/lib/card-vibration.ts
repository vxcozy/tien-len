'use client';

const preference = 'tien-len:card-vibration';
const pulses = { select: 8, play: 16, bomb: 28 };
let enabled: boolean | undefined;

export function cardVibration(): boolean | null {
  if (typeof window === 'undefined' || typeof window.navigator.vibrate !== 'function') return null;
  try {
    enabled ??= window.localStorage.getItem(preference) === 'on';
  } catch {
    enabled ??= false;
  }
  return enabled;
}

export function vibrateCard(event: keyof typeof pulses) {
  if (!cardVibration() || document.hidden) return;
  try {
    window.navigator.vibrate(pulses[event]);
  } catch {
    // Some embedded browsers expose the API but block vibration.
  }
}

export function setCardVibration(value: boolean) {
  enabled = value;
  try {
    window.localStorage.setItem(preference, value ? 'on' : 'off');
  } catch {
    // The preference still works for this tab.
  }
  if (value) vibrateCard('select');
}
