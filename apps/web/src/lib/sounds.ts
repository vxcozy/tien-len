'use client';

export type SoundName =
  | 'match-point'
  | 'moon-glass'
  | 'card-select'
  | 'card-play'
  | 'card-deal'
  | 'pass'
  | 'your-turn'
  | 'win'
  | 'bomb'
  | 'instant-win'
  | 'locked'
  | 'three-pair-bomb'
  | 'four-pair-bomb'
  | 'round-win';

// Web Audio API-based sound synthesizer (no external audio files needed)
let audioContext: AudioContext | null = null;
let enabled: boolean | undefined;
const preference = 'tien-len:sound';
const listeners = new Set<() => void>();

export function subscribeSound(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function soundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    enabled ??= window.localStorage.getItem(preference) !== 'off';
  } catch {
    // Private browsing may block storage. Keep the preference for this tab.
    enabled ??= true;
  }
  return enabled;
}

/** Call from an actual player gesture. Browsers may suspend audio between turns. */
export async function unlockSound(): Promise<void> {
  if (!soundEnabled() || typeof AudioContext === 'undefined') return;
  try {
    audioContext ??= new AudioContext();
    if (audioContext.state !== 'running') await audioContext.resume();
  } catch {
    // Audio may be unavailable in an embedded browser.
  }
}

export function setSoundEnabled(value: boolean): void {
  enabled = value;
  listeners.forEach(listener => listener());
  try {
    window.localStorage.setItem(preference, value ? 'on' : 'off');
  } catch {
    // The in-memory setting still applies.
  }
  if (value) unlockSound();
  else if (audioContext) {
    void audioContext.close().catch(() => {});
    audioContext = null;
  }
}

/** Play a synthesized sound effect */
export function playSound(name: SoundName): void {
  const ctx = audioContext;
  if (!enabled || !ctx || ctx.state !== 'running' || document.hidden) return;
  try {
    switch (name) {
      case 'match-point':
        playGlassChime(ctx, .48);
        break;
      case 'moon-glass':
        playGlassChime(ctx);
        break;
      case 'card-select':
      case 'card-play':
      case 'card-deal':
        playCardSound(ctx, name);
        break;
      case 'pass':
        playPassSound(ctx);
        break;
      case 'your-turn':
        playTurnSound(ctx);
        break;
      case 'win':
        playWinSound(ctx);
        break;
      case 'bomb':
        playBombSound(ctx);
        break;
      case 'instant-win':
        playInstantWinSound(ctx);
        break;
      case 'locked':
        playLockedSound(ctx);
        break;
      case 'three-pair-bomb':
        playThreePairBombSound(ctx);
        break;
      case 'four-pair-bomb':
        playFourPairBombSound(ctx);
        break;
      case 'round-win':
        playRoundWinSound(ctx);
        break;
    }
  } catch {
    // Silently fail - sound is not critical
  }
}

export async function playGiftChime() {
  await unlockSound();
  playSound('moon-glass');
}

// A single glass strike with faint, shorter-lived overtones.
function playGlassChime(ctx: AudioContext, pitch = 1) {
  const now = ctx.currentTime;
  for (const [frequency, level, duration] of [[880, .065, 1.15], [2086, .024, .55], [3512, .009, .26]]) {
    const wave = ctx.createOscillator();
    const envelope = ctx.createGain();
    wave.frequency.value = frequency * pitch;
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(level, now + .008);
    envelope.gain.exponentialRampToValueAtTime(.0001, now + duration);
    wave.connect(envelope).connect(ctx.destination);
    wave.start(now);
    wave.stop(now + duration);
  }
}

// Render the paper texture and the dull knock of the felt once per context.
// Only the source and a little pitch variation change on repeated deals.
const cards = {
  'card-select': { duration: .035, attack: .001, paper: .095, knock: .038, frequency: 540 },
  'card-deal':   { duration: .085, attack: .016, paper: .105, knock: 0, frequency: 0 },
  'card-play':   { duration: .115, attack: .002, paper: .17, knock: .125, frequency: 165 },
};
type CardSound = keyof typeof cards;
const samples = new WeakMap<AudioContext, Partial<Record<CardSound, AudioBuffer>>>();

function cardSample(ctx: AudioContext, name: CardSound) {
  const { duration, attack, paper, knock, frequency } = cards[name];
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Subtract two low passes to keep the rustle in the mid/high frequencies.
  const fast = 1 - Math.exp(-2 * Math.PI * 6300 / ctx.sampleRate);
  const slow = 1 - Math.exp(-2 * Math.PI * 1050 / ctx.sampleRate);
  let high = 0;
  let low = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / ctx.sampleRate;
    const noise = Math.random() * 2 - 1;
    high += fast * (noise - high);
    low += slow * (noise - low);
    const envelope = Math.min(t / attack, 1) * (1 - t / duration) ** 3;
    const tap = Math.sin(2 * Math.PI * frequency * t) * Math.exp(-45 * t);
    data[i] = envelope * (paper * (high - low) + knock * tap);
  }
  return buffer;
}

function playCardSound(ctx: AudioContext, name: CardSound) {
  let cache = samples.get(ctx);
  if (!cache) {
    cache = {};
    samples.set(ctx, cache);
  }
  const source = ctx.createBufferSource();
  source.buffer = cache[name] ??= cardSample(ctx, name);
  source.playbackRate.value = .96 + Math.random() * .08;
  source.connect(ctx.destination);
  source.start();
}

function playPassSound(ctx: AudioContext): void {
  // Low soft tone
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.type = 'sine';
  osc.frequency.setValueAtTime(300, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.15);

  gain.gain.setValueAtTime(0.08, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);

  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.15);
}

function playTurnSound(ctx: AudioContext): void {
  // Pleasant notification chime
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.type = 'sine';
  osc.frequency.setValueAtTime(523, ctx.currentTime); // C5
  osc.frequency.setValueAtTime(659, ctx.currentTime + 0.1); // E5

  gain.gain.setValueAtTime(0.1, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);

  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.25);
}

function playWinSound(ctx: AudioContext): void {
  // Ascending triumphant arpeggio
  const notes = [523, 659, 784, 1047]; // C5, E5, G5, C6
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.12);

    gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.12);
    gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + i * 0.12 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.12 + 0.3);

    osc.start(ctx.currentTime + i * 0.12);
    osc.stop(ctx.currentTime + i * 0.12 + 0.3);
  });
}

function playBombSound(ctx: AudioContext): void {
  // Deep dramatic impact with rumble
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(200, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(25, ctx.currentTime + 0.4);

  gain.gain.setValueAtTime(0.2, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);

  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.4);

  // Add a noise burst for impact
  const bufferSize = ctx.sampleRate * 0.1;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.12, ctx.currentTime);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
  source.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  source.start(ctx.currentTime);
}

function playInstantWinSound(ctx: AudioContext): void {
  // Dramatic ascending fanfare
  const notes = [392, 523, 659, 784, 1047, 1319]; // G4, C5, E5, G5, C6, E6
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.08);

    gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.08);
    gain.gain.linearRampToValueAtTime(0.15, ctx.currentTime + i * 0.08 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.08 + 0.4);

    osc.start(ctx.currentTime + i * 0.08);
    osc.stop(ctx.currentTime + i * 0.08 + 0.4);
  });
}

function playLockedSound(ctx: AudioContext): void {
  // Descending warning tone
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.type = 'square';
  osc.frequency.setValueAtTime(400, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.3);

  gain.gain.setValueAtTime(0.08, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);

  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.3);
}

function playThreePairBombSound(ctx: AudioContext): void {
  // Bomb with a mid-tone rumble
  playBombSound(ctx);
  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.connect(gain2);
  gain2.connect(ctx.destination);

  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(120, ctx.currentTime + 0.05);
  osc2.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.35);

  gain2.gain.setValueAtTime(0.1, ctx.currentTime + 0.05);
  gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

  osc2.start(ctx.currentTime + 0.05);
  osc2.stop(ctx.currentTime + 0.35);
}

function playFourPairBombSound(ctx: AudioContext): void {
  // Even more dramatic bomb
  playBombSound(ctx);
  // Double rumble
  [0.05, 0.15].forEach((offset) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(100, ctx.currentTime + offset);
    osc.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + offset + 0.3);

    gain.gain.setValueAtTime(0.12, ctx.currentTime + offset);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.3);

    osc.start(ctx.currentTime + offset);
    osc.stop(ctx.currentTime + offset + 0.3);
  });
}

function playRoundWinSound(ctx: AudioContext): void {
  // Quick celebratory chime (2 notes)
  const notes = [659, 880]; // E5, A5
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.1);

    gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.1);
    gain.gain.linearRampToValueAtTime(0.1, ctx.currentTime + i * 0.1 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.1 + 0.2);

    osc.start(ctx.currentTime + i * 0.1);
    osc.stop(ctx.currentTime + i * 0.1 + 0.2);
  });
}
