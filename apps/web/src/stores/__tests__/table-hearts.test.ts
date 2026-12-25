import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test, { type TestContext } from 'node:test';
import type { Socket } from 'socket.io-client';
import { HEART_COOLDOWN_MS, HEART_REPLY_MS } from '@tienlen/shared';
import { listenForHearts, type HeartFeedback } from '../table-hearts';

function setup(t: TestContext) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const page = Object.assign(new EventTarget(), { hidden: false });
  const ack = Promise.withResolvers<{ success: boolean }>();
  const socket = Object.assign(new EventEmitter(), {
    connected: true,
    volatile: { timeout: () => ({ emitWithAck: () => ack.promise }) },
  });
  let latest: HeartFeedback = { cue: null, cooling: false };
  let sounds = 0;
  const hearts = listenForHearts(socket as unknown as Socket,
    { matchId: 'deal', me: 'a', partnerId: 'b' },
    value => { latest = value; }, () => { sounds++; }, page);
  t.after(hearts.dispose);
  return {
    ...hearts, socket, ack,
    state: () => ({ ...latest, sounds }),
    receive(playerId: string, paired = false) {
      socket.emit('table_heart', { matchId: 'deal', playerId, paired });
    },
    hide(hidden: boolean) {
      page.hidden = hidden;
      page.dispatchEvent(new Event('visibilitychange'));
    },
  };
}

test('a timeout after delivery preserves the paired celebration and original cooldown', async t => {
  const h = setup(t);
  const sending = h.send();
  h.receive('a');
  t.mock.timers.tick(1200);
  h.receive('b', true);
  h.ack.reject(new Error('timeout'));
  await sending;
  assert.deepEqual(h.state(), { cue: 'paired', cooling: true, sounds: 1 });
  t.mock.timers.tick(HEART_COOLDOWN_MS - 1201);
  assert.deepEqual(h.state(), { cue: null, cooling: true, sounds: 1 });
  t.mock.timers.tick(1);
  assert.equal(h.state().cooling, false);
});

test('a rejected send keeps a newer incoming heart available for a reply', async t => {
  const h = setup(t);
  const sending = h.send();
  h.receive('b');
  h.ack.resolve({ success: false });
  await sending;
  assert.deepEqual(h.state(), { cue: 'received', cooling: false, sounds: 1 });
});

test('a failed send without delivery reports the failure and permits retry', async t => {
  const h = setup(t);
  const sending = h.send();
  h.ack.reject(new Error('timeout'));
  await sending;
  assert.deepEqual(h.state(), { cue: 'failed', cooling: false, sounds: 0 });
});

test('a hidden heart chimes once on return and retains its original deadline', t => {
  const h = setup(t);
  h.hide(true);
  h.receive('b');
  assert.deepEqual(h.state(), { cue: null, cooling: false, sounds: 0 });
  t.mock.timers.tick(HEART_REPLY_MS - 1);
  h.hide(false);
  h.hide(true);
  h.hide(false);
  assert.deepEqual(h.state(), { cue: 'received', cooling: false, sounds: 1 });
  t.mock.timers.tick(1);
  assert.equal(h.state().cue, null);
});

test('a throttled background timer cannot replay an expired heart on return', t => {
  const h = setup(t);
  h.hide(true);
  h.receive('b');
  t.mock.timers.setTime(Date.now() + HEART_REPLY_MS);
  h.hide(false);
  assert.deepEqual(h.state(), { cue: null, cooling: false, sounds: 0 });
});

test('partner disconnect clears the reply glow and invalidates an outstanding send', async t => {
  const h = setup(t);
  h.receive('b');
  const sending = h.send();
  h.socket.emit('player_disconnected', { playerId: 'b' });
  h.socket.emit('player_reconnected', { playerId: 'b' });
  h.ack.resolve({ success: false });
  await sending;
  assert.deepEqual(h.state(), { cue: null, cooling: false, sounds: 1 });
  h.receive('b');
  assert.deepEqual(h.state(), { cue: 'received', cooling: false, sounds: 2 });
  h.dispose();
  assert.equal(h.socket.listenerCount('table_heart'), 0);
});
