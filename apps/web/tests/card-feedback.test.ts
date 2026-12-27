import assert from 'node:assert/strict';
import test from 'node:test';
import { cardVibration, setCardVibration, vibrateCard } from '../src/lib/card-vibration';
import { playSound, setSoundEnabled, unlockSound } from '../src/lib/sounds';

function browser(t: test.TestContext, globals: Record<string, unknown>) {
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else Reflect.deleteProperty(globalThis, key);
    });
  }
}

test('card vibration is optional, independent of mute and safe with blocked APIs', t => {
  const pulses: number[] = [];
  const navigator = { vibrate(ms: number) { pulses.push(ms); } };
  const document = { hidden: false };
  const storage = new Map<string, string>();
  const localStorage = { getItem: storage.get.bind(storage), setItem: storage.set.bind(storage) };
  const window = { navigator, localStorage };
  browser(t, { window, document });
  assert.equal(cardVibration(), false);
  vibrateCard('select');
  assert.deepEqual(pulses, []);
  setSoundEnabled(false);
  setCardVibration(true);
  assert.equal(storage.get('tien-len:card-vibration'), 'on');
  assert.equal(storage.get('tien-len:sound'), 'off');
  vibrateCard('play');
  vibrateCard('bomb');
  assert.equal(pulses.length, 3);
  assert.ok(0 < pulses[0] && pulses[0] < pulses[1] && pulses[1] < pulses[2] && pulses[2] <= 30);
  document.hidden = true;
  vibrateCard('play');
  document.hidden = false;
  t.mock.method(localStorage, 'setItem', () => { throw new Error('private tab'); });
  setCardVibration(false);
  vibrateCard('select');
  assert.equal(pulses.length, 3);
  t.mock.method(navigator, 'vibrate', () => { throw new Error('blocked'); });
  assert.doesNotThrow(() => setCardVibration(true));
  Reflect.deleteProperty(navigator, 'vibrate');
  assert.equal(cardVibration(), null);
  assert.doesNotThrow(() => vibrateCard('play'));
});

test('selection, deal and landing reuse distinct, short samples and respect mute and visibility', async t => {
  const played: Float32Array[] = [];
  class Context {
    sampleRate = 48000;
    state = 'running';
    async close() { this.state = 'closed'; }
    createBuffer(_channels: number, size: number) {
      const data = new Float32Array(size);
      return { getChannelData: () => data };
    }
    createBufferSource() {
      return {
        buffer: null as ReturnType<Context['createBuffer']> | null,
        playbackRate: { value: 1 },
        connect() {},
        start() { played.push(this.buffer!.getChannelData()); },
      };
    }
  }
  const document = { hidden: false };
  browser(t, { window: { localStorage: { setItem() {} } }, document, AudioContext: Context });
  setSoundEnabled(true);
  await unlockSound();
  playSound('card-select');
  playSound('card-deal');
  playSound('card-play');
  playSound('card-deal');
  assert.equal(played.length, 4);
  assert.equal(played[1], played[3]);
  assert.ok(played[0].length < played[1].length && played[1].length < played[2].length);
  for (const samples of played) {
    assert.ok(samples.length <= 48000 * .12);
    assert.ok(samples.some(value => Math.abs(value) > .01));
    assert.ok(samples.every(value => Math.abs(value) < .5));
    assert.ok(Math.abs(samples[0]) < .001 && Math.abs(samples.at(-1)!) < .001);
  }
  document.hidden = true;
  playSound('card-play');
  document.hidden = false;
  setSoundEnabled(false);
  playSound('card-select');
  assert.equal(played.length, 4);
});
