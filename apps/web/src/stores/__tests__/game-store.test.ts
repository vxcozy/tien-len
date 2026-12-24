import assert from 'node:assert/strict';
import test from 'node:test';
import { useGameStore as store } from '../game-store';

const state = store.getState;

test.afterEach(() => store.setState(store.getInitialState(), true));

test('leaving solo clears the session and cancels the AI before the next deal', t => {
  t.mock.method(Math, 'random', () => 0.99999);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  state().startSinglePlayer();
  const old = state().game!;
  state().toggleCard('3s');
  state().playSelected();
  state().exitSinglePlayer();
  t.mock.timers.tick(1000);
  assert.equal(old.getStateForPlayer('human').turnHistory.length, 1);
  assert.equal(state().mode, 'idle');
  assert.equal(state().clientState, null);
  assert.equal(state().game, null);
  state().startSinglePlayer();
  assert.notEqual(state().game, old);
  assert.equal(state().clientState!.turnHistory.length, 0);
});

test('a solo hint selects a legal opening, never submits it and respects turn ownership', t => {
  t.mock.method(Math, 'random', () => 0.99999);
  state().startSinglePlayer();
  assert.equal(state().selectHint(), true);
  assert.equal(state().selectedCardIds.has('3s'), true);
  assert.equal(state().canPlaySelection(), true);
  assert.equal(state().clientState!.turnHistory.length, 0);
  state().clearSelection();
  assert.equal(state().selectedCardIds.size, 0);
  state().toggleCard('3s');
  state().playSelected();
  assert.equal(state().selectHint(), false);
  assert.equal(state().selectedCardIds.size, 0);
});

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

test('solo hints leave passing to the player when no reply can beat the table', t => {
  t.mock.method(Math, 'random', () => 0.99999);
  state().startSinglePlayer(2);
  const game = state().game!;
  game.playCards('human', ['3s']);
  game.playCards('ai0', ['2c']);
  store.setState({ clientState: game.getStateForPlayer('human') });
  assert.equal(state().canPass(), true);
  assert.equal(state().selectHint(), false);
  assert.equal(state().selectedCardIds.size, 0);
  assert.equal(game.getCurrentPlayerId(), 'human');
  assert.equal(game.getStateForPlayer('human').turnHistory.length, 2);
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
