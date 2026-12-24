import assert from 'node:assert/strict';
import test from 'node:test';
import { useGameStore as store } from '../game-store';

const state = store.getState;

test.afterEach(() => store.setState(store.getInitialState(), true));

test('solo opening play needs 3s and sorting preserves the selection and engine hand', t => {
  // Leave the deck in order so the first hand contains 3s.
  t.mock.method(Math, 'random', () => 0.99999);
  state().startSinglePlayer();
  const hand = state().game!.getStateForPlayer('human').myHand;
  assert.equal(hand[0].id, '3s');
  state().toggleCard('4s');
  assert.equal(state().canPlaySelection(), false);
  state().playSelected();
  assert.equal(state().game!.getStateForPlayer('human').turnHistory.length, 0);
  state().clearSelection();
  state().toggleCard('3s');
  state().sortMyHand();
  assert.deepEqual(state().clientState!.myHand, [...hand].reverse());
  assert.deepEqual(state().game!.getStateForPlayer('human').myHand, hand);
  assert.equal(state().canPlaySelection(), true);
  state().playSelected();
  assert.equal(state().clientState!.turnHistory.length, 1);
  assert.equal(state().clientState!.myHand.some(card => card.id === '3s'), false);
  assert.equal(state().selectedCardIds.size, 0);
  assert.equal(state().isMyTurn(), false);
  state().pass();
  assert.equal(state().clientState!.turnHistory.length, 1);
});

test('a queued AI callback cannot take a turn in a replacement game', t => {
  // The first shuffle swap moves 3s to the last player.
  t.mock.method(Math, 'random', () => 0);
  const turns: Array<() => void> = [];
  t.mock.method(globalThis, 'setTimeout', (callback: () => void) => {
    turns.push(callback);
    return turns.length;
  });
  state().startSinglePlayer();
  state().startSinglePlayer();
  assert.equal(turns.length, 2);
  turns[0]();
  assert.equal(state().clientState!.turnHistory.length, 0);
  turns[1]();
  assert.equal(state().clientState!.turnHistory.length, 1);
});
