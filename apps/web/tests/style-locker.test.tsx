import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test, { type TestContext } from 'node:test';
import { renderToStaticMarkup as render } from 'react-dom/server';
import type { Socket } from 'socket.io-client';
import { REACTIONS, REACTION_COOLDOWN_MS, type PlayerState } from '@tienlen/shared';
import { StyleLocker } from '../src/components/collection/style-locker';
import { Sticker, reactionLabels } from '../src/components/game/reaction-art';
import { TableReactions } from '../src/components/game/table-reactions';
import { VictoryArt, VictoryEffect } from '../src/components/game/victory-effect';
import { createStyleStore, equippedStyles, packs, victories } from '../src/stores/style-locker';
import { listenForReactions, type ReactionFeedback } from '../src/stores/table-reactions';

const fresh = { games: 0, xp: 0, wins: 0 };
const veteran = { games: 8, xp: 280, wins: 5 };

function storage() {
  const items = new Map<string, string>();
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => { items.set(key, value); },
  };
}

test('the locker shows previews and exact milestones before any matches are played', () => {
  const html = render(<StyleLocker />);
  for (const item of [...packs, ...victories]) assert.ok(html.includes(item.name));
  assert.match(html, /Locked · 0\/3 games/);
  assert.match(html, /Locked · 0\/100 XP/);
  assert.match(html, /Locked · 0\/5 wins/);
  assert.equal(html.match(/aria-pressed="true"/g)?.length, 2);
  assert.doesNotMatch(html, /aria-pressed="false"/);
  assert.equal(render(<VictoryEffect />), '');
});

test('each style unlocks at its exact milestone and locked or unrelated choices never save', () => {
  const local = storage();
  const prefs = createStyleStore(() => local);
  for (const category of ['pack', 'victory'] as const) {
    const catalog = category === 'pack' ? packs : victories;
    for (const item of catalog) {
      if (item.goal === 0) continue;
      const before = { ...veteran, [item.stat]: item.goal - 1 };
      const after = { ...before, [item.stat]: item.goal };
      const previous = prefs.store.getState();
      prefs.equip(category, item.id, before);
      prefs.equip(category, 'constructor', veteran);
      prefs.equip(category, category === 'pack' ? 'koi' : 'reef', veteran);
      assert.equal(prefs.store.getState(), previous);
      prefs.equip(category, item.id, after);
      assert.equal(equippedStyles(after, prefs.store.getState())[category], item);
      assert.equal(equippedStyles(before, prefs.store.getState())[category], catalog[0]);
    }
  }
});

test('packs, victories and mute survive reload independently of the collection record', () => {
  const local = storage();
  local.setItem('tien-len:collection:v1', 'untouched');
  const tab = createStyleStore(() => local);
  tab.equip('pack', 'reef', veteran);
  tab.equip('victory', 'lotus', veteran);
  tab.mute(true);
  const reload = createStyleStore(() => local);
  reload.refresh();
  assert.deepEqual(equippedStyles(veteran, reload.store.getState()), { pack: packs[1], victory: victories[2] });
  assert.equal(reload.store.getState().muted, true);
  assert.deepEqual(equippedStyles(fresh, reload.store.getState()), { pack: packs[0], victory: victories[0] });
  reload.equip('victory', 'none', veteran);
  tab.mute(false);
  tab.refresh();
  assert.equal(tab.store.getState().victory, 'none');
  assert.equal(tab.store.getState().pack, 'reef');
  assert.equal(tab.store.getState().muted, false);
  assert.equal(local.getItem('tien-len:collection:v1'), 'untouched');
  for (const key of local.items.keys()) {
    if (key !== 'tien-len:collection:v1') local.setItem(key, '__proto__');
  }
  tab.refresh();
  assert.deepEqual(equippedStyles(veteran, tab.store.getState()), { pack: packs[0], victory: victories[0] });
  assert.equal(tab.store.getState().muted, false);
});

test('when storage is unavailable, session choices survive further refreshes', () => {
  const prefs = createStyleStore(() => { throw new Error('blocked'); });
  prefs.refresh();
  prefs.equip('pack', 'feast', veteran);
  prefs.mute(true);
  prefs.refresh();
  assert.deepEqual(prefs.store.getState(), { pack: 'feast', victory: '', muted: true, saved: false });
});

test('every reaction and victory has distinct vector shapes even without color or labels', () => {
  assert.deepEqual(['laugh', 'tease', 'clap', ...packs.flatMap(pack => [...pack.stickers])], REACTIONS);
  const art = [
    ...REACTIONS.map(kind => render(<Sticker kind={kind} />)),
    ...victories.map(({ id }) => render(<VictoryArt id={id} />)),
  ];
  const paths = art.map(svg => {
    assert.match(svg, /^<svg [^>]*aria-hidden="true"/);
    assert.doesNotMatch(svg, /<image|<text|href=|url\(/);
    const shapes = svg.match(/ d="[^"]+"/g);
    assert.ok(shapes?.length);
    return shapes.join('');
  });
  assert.equal(new Set(paths).size, art.length);
});

function seats(size: number): PlayerState[] {
  return Array.from({ length: size }, (_, index) => ({
    id: String(index), name: 'Bảo ' + index, isActive: true, handSize: 6, hasPassed: false,
    finishPosition: null, isLocked: false,
  }));
}

test('every room size and the partner-only call expose the starter pack and independent mute', () => {
  const peer = seats(2)[1];
  const markup = [render(<TableReactions matchId="deal" me="0" partner={peer} />)];
  for (let size = 2; size <= 8; ++size) {
    markup.push(render(<TableReactions matchId="deal" me="0" players={seats(size)} />));
  }
  for (const html of markup) {
    assert.match(html, /aria-label="Send a reaction"/);
    assert.match(html, /role="switch" aria-label="Mute reactions" aria-checked="false"/);
    for (const kind of REACTIONS.slice(0, 6)) assert.ok(html.includes(reactionLabels[kind]));
    for (const kind of REACTIONS.slice(6)) assert.ok(!html.includes(reactionLabels[kind]));
    assert.doesNotMatch(html, /send_heart|Send a heart/);
  }
});

function channel(t: TestContext) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const page = Object.assign(new EventTarget(), { hidden: false });
  const sent: unknown[] = [];
  const socket = Object.assign(new EventEmitter(), {
    connected: true, volatile: { emit: (...args: unknown[]) => sent.push(args) },
  });
  const players = seats(8);
  const updates: ReactionFeedback[] = [];
  const listener = listenForReactions(socket as unknown as Socket, 'deal', '0',
    id => players.find(p => p.id === id)?.name, value => updates.push(value), page);
  t.after(listener.dispose);
  return {
    ...listener, socket, page, sent, latest: () => updates.at(-1),
    receive(playerId: string, kind = 'clap', matchId = 'deal') {
      socket.emit('table_reaction', { matchId, playerId, kind });
    },
  };
}

test('a local tap locks immediately, the server echo confirms, and other seats never reset cooldown', t => {
  const c = channel(t);
  c.send('wave');
  c.send('laugh');
  assert.deepEqual(c.sent, [['send_reaction', { matchId: 'deal', kind: 'wave' }]]);
  assert.equal(c.latest()?.sticker, null);
  c.receive('0', 'wave');
  assert.equal(c.latest()?.sticker?.name, 'You');
  t.mock.timers.tick(REACTION_COOLDOWN_MS - 1);
  assert.equal(c.latest()?.sticker, null);
  c.receive('7', 'gg');
  assert.equal(c.latest()?.sticker?.name, 'Bảo 7');
  assert.equal(c.latest()?.seconds, 1);
  c.send('wave');
  assert.equal(c.sent.length, 1);
  t.mock.timers.tick(1);
  assert.equal(c.latest()?.seconds, 0);
  c.send('tease');
  assert.equal(c.sent.length, 2);
});

test('stale and unknown events, background tabs, mute and disconnect cannot replay reactions', t => {
  const c = channel(t);
  c.receive('1', 'wave', 'old');
  c.receive('stranger');
  c.receive('0', 'toString');
  c.socket.emit('table_reaction', { matchId: 'deal', kind: 'clap' });
  assert.equal(c.latest(), undefined);
  c.receive('2', 'thinking');
  assert.equal(c.latest()?.sticker?.kind, 'thinking');
  c.setMuted(true);
  c.receive('4');
  c.send('laugh');
  assert.equal(c.latest()?.sticker, null);
  c.setMuted(false);
  c.page.hidden = true;
  c.receive('5');
  c.page.hidden = false;
  c.page.dispatchEvent(new Event('visibilitychange'));
  assert.equal(c.latest()?.sticker, null);
  c.receive('6');
  c.socket.connected = false;
  c.socket.emit('disconnect');
  c.send('laugh');
  assert.equal(c.latest()?.sticker, null);
  assert.equal(c.sent.length, 0);
  c.dispose();
  assert.equal(c.socket.listenerCount('table_reaction'), 0);
  assert.equal(c.socket.listenerCount('disconnect'), 0);
});
