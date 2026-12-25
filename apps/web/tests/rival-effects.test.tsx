import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { createDeck, TienLenGame } from '@tienlen/engine';
import { RivalEffects, rivalEffects } from '../src/components/game/rival-effects';
import { CARD_STEP, LANDING, standingsDelay } from '../src/components/game/table-feedback';

// Start from known mid-game hands, then let the engine apply every play and pass.
function table(...hands: string[]) {
  const ids = ['me', 'minh', 'linh'].slice(0, hands.length);
  const game = new TienLenGame(ids, new Map());
  const state = game.getFullState();
  state.phase = 'playing';
  state.isFirstTurnOfGame = false;
  const deck = new Map(createDeck().map(card => [card.id, card]));
  hands.forEach((hand, index) => {
    state.hands.set(ids[index], hand.split(' ').map(id => {
      const card = deck.get(id);
      assert.ok(card, id);
      deck.delete(id);
      return card;
    }));
  });
  return { game, snapshot: () => game.getStateForPlayer('me') };
}

test('each kind of bomb lights the felt at its last landing, even when a pass leaves it in view', () => {
  for (const [lead, bomb] of [
    ['2h', '3s 3c 3h 3d'],
    ['2h', '3s 3c 4s 4c 5s 5c'],
    ['2h 2d', '3s 3c 4s 4c 5s 5c 6s 6c'],
  ]) {
    const { game, snapshot } = table(lead + ' 7d 8c', bomb + ' 9h 9s', 'Js Qd');
    const start = snapshot();
    game.playCards('me', lead.split(' '));
    const before = snapshot();
    assert.deepEqual(rivalEffects(start, before).cues, []);
    const cards = bomb.split(' ');
    game.playCards('minh', cards);
    const landed = snapshot();
    const { cues } = rivalEffects(before, landed);
    assert.deepEqual(cues.map(cue => cue.kind), ['bomb']);
    assert.equal(cues[0].delay, LANDING + (cards.length - 1) * CARD_STEP);
    assert.deepEqual(rivalEffects(null, landed).cues, []);
    assert.deepEqual(rivalEffects(landed, structuredClone(landed)).cues, []);
    game.pass('linh');
    const passed = snapshot();
    assert.ok(passed.currentCombination);
    assert.deepEqual(rivalEffects(landed, passed).cues, []);
    game.pass('me');
    assert.equal(snapshot().currentCombination, null);
    assert.deepEqual(rivalEffects(passed, snapshot()).cues, []);
  }
});

test('a rollback, idle snapshot or different deal cannot resurrect an old bomb', () => {
  const { game, snapshot } = table('4c 4s 4h 4d 6s', '9c Qs');
  const before = snapshot();
  game.playCards('me', ['4c', '4s', '4h', '4d']);
  const after = snapshot();
  const { cues } = rivalEffects(before, after);
  assert.deepEqual(cues.map(cue => cue.kind), ['bomb', 'last-card']);
  assert.ok(cues[1].delay > cues[0].delay);
  const stale = rivalEffects(after, before);
  assert.deepEqual(stale.cues, []);
  assert.deepEqual(rivalEffects(stale.snapshot, after).cues, []);
  assert.deepEqual(rivalEffects(after, { ...after, turnHistory: [] }).cues, []);
  const rematch = { ...after, matchId: 'another-deal' };
  assert.deepEqual(rivalEffects(before, rematch).cues, []);
  assert.deepEqual(rivalEffects(rematch, structuredClone(rematch)).cues, []);
});

test('a rival reaching one card gets one cue and a second-place human gets no victory', () => {
  const { game, snapshot } = table('3s 7h', '4s 6c', '9s Qd');
  const start = snapshot();
  game.playCards('me', ['3s']);
  const mine = snapshot();
  assert.deepEqual(rivalEffects(start, mine).cues.map(c => c.kind), ['last-card']);
  game.playCards('minh', ['4s']);
  const rival = snapshot();
  assert.deepEqual(rivalEffects(mine, rival).cues.map(c => c.kind), ['last-card']);
  game.pass('linh');
  assert.deepEqual(rivalEffects(rival, snapshot()).cues, []);
  game.pass('me');
  const lead = snapshot();
  game.playCards('minh', ['6c']);
  assert.deepEqual(rivalEffects(lead, snapshot()).cues, []);
  game.pass('linh');
  const before = snapshot();
  game.playCards('me', ['7h']);
  assert.deepEqual(snapshot().finishOrder, ['minh', 'me', 'linh']);
  assert.deepEqual(rivalEffects(before, snapshot()).cues, []);
});

test('winning with a bomb celebrates immediately and only once while bots play on', () => {
  const { game, snapshot } = table('3s 3h 3d 3c', '5s 6s', '9s Qd');
  const before = snapshot();
  game.playCards('me', ['3s', '3h', '3d', '3c']);
  const won = snapshot();
  assert.equal(won.phase, 'playing');
  assert.deepEqual(won.finishOrder, ['me']);
  const { cues } = rivalEffects(before, won);
  assert.deepEqual(cues.map(c => c.kind), ['bomb', 'victory']);
  assert.equal(cues[1].delay, LANDING + 3 * CARD_STEP);
  assert.deepEqual(rivalEffects(null, won).cues, []);
  assert.deepEqual(rivalEffects(won, structuredClone(won)).cues, []);
  game.pass('minh');
  game.pass('linh');
  const lead = snapshot();
  assert.deepEqual(rivalEffects(won, lead).cues, []);
  game.playCards('minh', ['5s']);
  assert.ok(!rivalEffects(lead, snapshot()).cues.some(c => c.kind === 'victory'));
});

test('the final two-seat celebration fits before standings after history rolls over', () => {
  const { game, snapshot } = table('3s 4s 5s 6s 7s 8s 9s 10s Js Qs Ks As 2s', '4h 5h');
  for (const card of snapshot().myHand.slice(0, -1)) {
    game.playCards('me', [card.id]);
    game.pass('minh');
  }
  const before = snapshot();
  game.playCards('me', [before.myHand[0].id]);
  const won = snapshot();
  assert.equal(before.turnHistory.length, 20);
  assert.equal(won.turnHistory.length, 20);
  assert.equal(won.phase, 'gameEnd');
  const { cues } = rivalEffects(before, won);
  assert.deepEqual(cues.map(c => c.kind), ['victory']);
  assert.equal(cues[0].delay, LANDING);
  assert.ok(cues[0].duration > 0);
  assert.ok(cues[0].delay + cues[0].duration <= standingsDelay(won.currentCombination));
  const stale = rivalEffects(won, before);
  assert.deepEqual(rivalEffects(stale.snapshot, won).cues, []);
});

test('the decoration exposes no controls, focus stops or external assets', () => {
  const { snapshot } = table('3s 4s', '5h 6h');
  const html = renderToStaticMarkup(<RivalEffects state={snapshot()} />);
  assert.match(html, /^<div class="rival-effects" aria-hidden="true">/);
  assert.equal(html.match(/<svg\b[^>]*focusable="false"/g)?.length, 2);
  assert.doesNotMatch(html, /<(button|a|input|image|script)\b|\s(tabindex|role|href|src|aria-live)=/i);
});
