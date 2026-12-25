import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup as render } from 'react-dom/server';
import { HarborGift, GiftReveal } from '../src/components/gift/harbor-gift';
import { defaultNote, giftLink, giftNote, noteLimit } from '../src/lib/gift-link';
import { playGiftChime, setSoundEnabled } from '../src/lib/sounds';
import { shareTable } from '../src/lib/table-invite';
import { TableInvite } from '../src/components/gift/table-invite';

const origin = 'https://example.org';

test('gift links keep notes in the fragment and round-trip Vietnamese, emoji and URL characters', () => {
  const note = 'Tặng em ♥ 🌙\n3♠ + 4♦ & #1 = 100%';
  const url = new URL(giftLink(origin + '/?other=value', note));
  assert.equal(url.pathname, '/');
  assert.equal(url.search, '');
  assert.equal(giftNote(url.hash), note);
  assert.equal(giftLink(origin, defaultNote), origin + '/#gift');
  assert.equal(giftNote('#gift'), defaultNote);
  assert.equal(giftNote('#gift=' + 'a'.repeat(noteLimit + 1)), defaultNote);
  assert.equal(giftNote('#gifted'), null);
  assert.equal(giftNote(''), null);
});

test('home keeps the scene closed until invited, even for a returning player', () => {
  for (const opened of [false, true]) {
    const html = render(<HarborGift opened={opened} saved equipped={false}
      onPlay={() => assert.fail('unrequested game')} />);
    assert.match(html, /aria-haspopup="dialog"/);
    assert.ok(html.includes(opened ? 'Revisit Moonlit Harbor' : 'Open your gift'));
    assert.doesNotMatch(html, /<dialog[^>]* open|data-motif="lantern-boat"/);
  }
});

test('the reveal escapes the note and previews the playable matching card back', () => {
  const html = render(<GiftReveal saved note={'<script>alert("bad")</script>'} equipped={false} busy={false}
    onEquip={() => {}} onWrite={() => {}} />);
  assert.ok(html.includes('&lt;script&gt;'));
  assert.doesNotMatch(html, /<script>/);
  assert.ok(html.includes('data-back="moonlit"'));
  assert.ok(html.includes('data-motif="lantern-boat"'));
  assert.ok(html.includes('Light heart fireworks'));
  assert.ok(html.includes('Equip &amp; play Solo'));
  assert.ok(html.includes('Equip only'));
  assert.ok(html.includes('Write a note'));
  assert.ok(html.includes('href="/together"'));
});

test('an open seat offers an invitation and a full table lights the sky instead', () => {
  const waiting = render(<TableInvite code="ABC234" full={false} connected />);
  assert.match(waiting, /Invite someone/);
  assert.doesNotMatch(waiting, /love-fireworks/);
  const full = render(<TableInvite code="ABC234" full connected />);
  assert.match(full, /Both seats taken/);
  assert.match(full, /love-fireworks/);
  assert.doesNotMatch(full, /Invite someone/);
});

test('sharing sends only the table link and cancellation never overwrites the clipboard', async () => {
  const writes: string[] = [];
  const clipboard = { async writeText(value: string) { writes.push(value); } };
  const links: Array<string | undefined> = [];
  const share = async (data?: ShareData) => { links.push(data?.url); };
  const result = await shareTable(origin + '/?name=Mai#gift=secret', 'ABC234', { clipboard, share });
  assert.equal(result.status, 'shared');
  assert.deepEqual(links, [origin + '/together/ABC234']);
  const cancel = async () => { throw new DOMException('Cancelled', 'AbortError'); };
  assert.equal((await shareTable(origin, 'ABC234', { clipboard, share: cancel })).status, 'cancelled');
  assert.deepEqual(writes, []);
  assert.equal((await shareTable(origin, 'ABC234', { clipboard })).status, 'copied');
  assert.deepEqual(writes, [origin + '/together/ABC234']);
  const denied = async () => { throw new Error('Unavailable'); };
  assert.deepEqual(await shareTable(origin, 'ABC234', { share: denied, clipboard: { writeText: denied } }),
    { status: 'manual', url: origin + '/together/ABC234' });
});

test('session-only gift never promises storage and can be replayed', () => {
  const html = render(<GiftReveal saved={false} note={null} equipped busy={false}
    onEquip={() => {}} onWrite={() => {}} />);
  assert.ok(html.includes('this tab only'));
  assert.ok(html.includes('Play Solo'));
  assert.doesNotMatch(html, /Equip only|Yours to keep/);
});

test('the gift waits for audio unlock and stays silent when muted', async t => {
  const starts: number[] = [];
  const stops: number[] = [];
  class SuspendedContext {
    currentTime = 1;
    state = 'suspended';
    async resume() {
      await Promise.resolve();
      this.state = 'running';
    }
    async close() { this.state = 'closed'; }
    createOscillator() {
      return {
        frequency: { value: 0 },
        connect: (target: unknown) => target,
        start: (time: number) => starts.push(time),
        stop: (time: number) => stops.push(time),
      };
    }
    createGain() {
      return {
        gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {},
      };
    }
  }
  const globals = { AudioContext: SuspendedContext, document: { hidden: false },
    window: { localStorage: { getItem: () => null, setItem() {} } } };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else Reflect.deleteProperty(globalThis, key);
    });
  }
  const chime = playGiftChime();
  assert.equal(starts.length, 0);
  await chime;
  assert.deepEqual(starts, [1, 1, 1]);
  assert.equal(stops.length, starts.length);
  assert.ok(stops.every(time => time > 1 && time < 2.2));
  setSoundEnabled(false);
  await playGiftChime();
  assert.equal(starts.length, 3);
});
