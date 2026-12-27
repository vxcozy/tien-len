import assert from 'node:assert/strict';
import test from 'node:test';
import { createDeck } from '@tienlen/engine';
import { playCards } from '../src/components/game/table-motion';
import { tableFeedback, standingsDelay, LANDING, CARD_STEP } from '../src/components/game/table-feedback';
import { useGameStore } from '../src/stores/game-store';

function deal(t: test.TestContext, players = 2) {
  t.mock.method(Math, 'random', () => .99999);
  t.after(() => useGameStore.setState(useGameStore.getInitialState(), true));
  useGameStore.getState().startSinglePlayer(players);
  return useGameStore.getState().game!;
}

test('match point sounds once on the deciding deal and stays quiet on repeated snapshots', t => {
  const game = deal(t);
  const hand = game.getStateForPlayer('human');
  const dateNight = { bestOf: 5 as const, winners: ['human', 'ai0'], interrupted: false };
  const regular = { ...hand, dateNight };
  const point = { ...hand, dateNight: { ...dateNight, winners: ['human', 'ai0', 'human', 'ai0'] } };
  const isPoint = (sound: { name: string }) => sound.name === 'match-point';
  assert.ok(!tableFeedback(null, regular).sounds.some(isPoint));
  assert.equal(tableFeedback({ ...regular, phase: 'gameEnd' }, point).sounds.filter(isPoint).length, 1);
  assert.ok(!tableFeedback(point, { ...point }).sounds.some(isPoint));
  const interrupted = {
    ...point, phase: 'gameEnd' as const, finishOrder: ['human', 'ai0'],
    dateNight: { ...point.dateNight, interrupted: true },
  };
  assert.deepEqual(tableFeedback(point, interrupted).sounds, []);
});

test('the final response travels even if it clears the pile and immediately earns the lead', t => {
  const game = deal(t, 3);
  const hands = game.getFullState().hands;
  hands.set('human', hands.get('human')!.slice(0, 1));
  game.playCards('human', ['3s']);
  game.pass('ai0');
  const before = game.getStateForPlayer('ai1');
  game.playCards('ai1', ['4d']);
  const after = game.getStateForPlayer('ai1');
  assert.equal(after.currentCombination, null);
  assert.equal(after.lastPlayedBy, null);
  assert.equal(after.players[after.currentPlayerIndex].id, 'ai1');
  const feedback = tableFeedback(before, after);
  assert.equal(feedback.motion, 'play');
  assert.equal(feedback.play?.playerId, 'ai1');
  assert.equal(feedback.play?.combination?.highCard.id, '4d');
  assert.equal(tableFeedback(null, after).play, undefined);
  assert.equal(tableFeedback(after, structuredClone(after)).play, undefined);
});

test('only a fresh hand or rematch deals, even if a player sorts or reconnects', t => {
  const game = deal(t);
  const start = game.getStateForPlayer('human');
  const opening = tableFeedback(null, start);
  assert.equal(opening.motion, 'deal');
  assert.equal(opening.sounds.at(-1)?.name, 'your-turn');
  assert.ok(opening.sounds.filter(sound => sound.name === 'card-deal').length > 1);
  assert.deepEqual(tableFeedback(start, { ...start, myHand: [...start.myHand].reverse() }).sounds, []);
  assert.equal(tableFeedback({ ...start, phase: 'gameEnd' }, start).motion, 'deal');
  game.playCards('human', ['3s']);
  const playing = game.getStateForPlayer('human');
  assert.deepEqual(tableFeedback(null, playing).sounds, []);
  assert.deepEqual(tableFeedback(playing, structuredClone(playing)).sounds, []);
});

test('each accepted play lands once through the 20-turn history rollover and final card', t => {
  const game = deal(t);
  const hand = game.getStateForPlayer('human').myHand;
  let previous = game.getStateForPlayer('human');
  for (const card of hand) {
    game.playCards('human', [card.id]);
    const played = game.getStateForPlayer('human');
    const feedback = tableFeedback(previous, played);
    assert.equal(feedback.motion, 'play');
    assert.deepEqual(feedback.sounds[1], { name: 'card-play', delay: LANDING });
    assert.deepEqual(feedback.localLanding, { delay: LANDING, pulse: 'play' });
    assert.equal(tableFeedback(played, structuredClone(played)).localLanding, undefined);
    if (played.phase === 'gameEnd') {
      assert.equal(feedback.sounds.at(-1)?.name, 'win');
      assert.deepEqual(tableFeedback(played, structuredClone(played)).sounds, []);
      break;
    }
    game.pass('ai0');
    previous = game.getStateForPlayer('human');
    assert.deepEqual(tableFeedback(played, previous).sounds.map(s => s.name), ['pass', 'your-turn']);
  }
  assert.equal(game.getPhase(), 'gameEnd');
  assert.equal(previous.turnHistory.length, 20);
});

test('a bomb replaces the ordinary landing sound and waits for the last card', t => {
  const game = deal(t);
  const deck = createDeck();
  const quad = deck.filter(card => card.rank === '3');
  const rest = deck.filter(card => card.rank !== '3');
  game.getFullState().hands.set('human', [...quad, ...rest.slice(0, 9)]);
  game.getFullState().hands.set('ai0', rest.slice(9, 22));
  const start = game.getStateForPlayer('human');
  game.playCards('human', quad.map(card => card.id));
  const feedback = tableFeedback(start, game.getStateForPlayer('human'));
  assert.equal(feedback.impactAt, LANDING + 3 * CARD_STEP);
  assert.deepEqual(feedback.localLanding, { delay: feedback.impactAt, pulse: 'bomb' });
  const opponent = tableFeedback({ ...start, myPlayerId: 'ai0' }, game.getStateForPlayer('ai0'));
  assert.equal(opponent.impactAt, feedback.impactAt);
  assert.equal(opponent.localLanding, undefined);
  assert.ok(standingsDelay(game.getStateForPlayer('human').currentCombination) >= feedback.impactAt + 380);
  assert.equal(standingsDelay(null), 0);
  assert.deepEqual(feedback.sounds, [
    { name: 'card-deal', delay: 0 },
    { name: 'bomb', delay: LANDING + 3 * CARD_STEP },
  ]);
});

test('a pair flies from its own card centers and touches down on the last sound', () => {
  const flights: { frames: Keyframe[]; duration: number; delay: number }[] = [];
  const cards = ['3s', '3c'].map((id, i) => ({
    dataset: { playCard: id },
    getBoundingClientRect: () => ({ left: 100 + i * 70, top: 200, width: 64, height: 88 }),
    animate(frames: Keyframe[], timing: { duration: number; delay: number }) {
      flights.push({ frames, ...timing });
    },
  }));
  const root = {
    querySelector: () => cards[0],
    querySelectorAll: (selector: string) => selector === '[data-play-card]' ? cards : [],
  } as unknown as HTMLElement;
  playCards(root, 'me', new Map([['3s', { x: 52, y: 444 }], ['3c', { x: 282, y: 444 }]]));
  assert.deepEqual(flights.map(f => f.frames[0].translate), ['-80px 200px', '80px 200px']);
  assert.deepEqual(flights.map(f => f.delay), [0, CARD_STEP]);
  for (const { frames, duration } of flights) {
    const contact = frames.find(frame => frame.translate === '0px 0px');
    assert.ok(contact?.offset);
    assert.equal(contact.offset * duration, LANDING);
    assert.ok(frames.some(frame => Number(frame.scale) > 1 && frame.offset! < contact.offset!));
    assert.equal(frames.at(-1)?.scale, '1');
    assert.equal(frames.at(-1)?.translate, '0px 0px');
  }
});
