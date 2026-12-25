import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { createDeck, detectCombination } from '@tienlen/engine';
import type { PlayerState } from '@tienlen/shared';
import { PokerTable } from '../src/components/game/poker-table';
import { rivalFor } from '../src/lib/rivalries';

function player(id: string, name: string, state: Partial<PlayerState> = {}): PlayerState {
  return {
    id, name, isActive: true, handSize: 7, finishPosition: null,
    hasPassed: false, isLocked: false, ...state,
  };
}

function play(...ids: string[]) {
  const combination = detectCombination(createDeck().filter(card => ids.includes(card.id)));
  assert.ok(combination);
  return combination;
}

const quad = play('3s', '3c', '3d', '3h');
const single = play('4c');

function table(actor: PlayerState, overrides: Partial<Parameters<typeof PokerTable>[0]> = {}) {
  return renderToStaticMarkup(
    <PokerTable solo players={[actor, player('me', 'You'), player('next', 'Mai')]}
      myPlayerId="me" currentPlayerId="next" currentCombination={quad} lastPlayedBy={actor.id}
      {...overrides} />
  );
}

test('only the bomb owner reacts with their own style and line, even after seat rotation', () => {
  for (const [name, combination] of [
    ['Minh', quad],
    ['Linh', play('3s', '3c', '4s', '4c', '5s', '5c')],
    ['Duc', play('3s', '3c', '4s', '4c', '5s', '5c', '6s', '6c')],
  ] as const) {
    const rival = rivalFor(name);
    assert.ok(rival);
    const html = table(player('actor', name), { currentCombination: combination });
    const [, next, owner] = html.split('data-seat="');
    assert.match(next, /^next" aria-current="true"/);
    assert.match(next, /data-mood="shocked"/);
    assert.doesNotMatch(next, /rival-reaction/);
    assert.match(owner, /^actor"/);
    assert.match(owner, /data-mood="leading"/);
    assert.match(owner, /data-rival-reaction="bomb"/);
    assert.ok(owner.includes(`data-style="${rival.style}"`));
    assert.ok(owner.includes(`>${rival.quip}</span>`));
    assert.ok(owner.includes(`>${rival.tell}</span>`));
    assert.doesNotMatch(html, /data-last-card|has 1 card left/);
  }
});

test('a last card takes priority over a bomb and remains announced without repeating the line', () => {
  const actor = player('actor', 'Hoa', { handSize: 1 });
  for (const currentCombination of [single, quad]) {
    const html = table(actor, { currentCombination });
    assert.match(html, /data-mood="last-card"/);
    assert.match(html, /data-rival-reaction="last-card"/);
    assert.equal(html.match(/class="rival-quip"/g)?.length, 1);
    assert.match(html, /data-last-card="true"[^>]*>1<\/span>/);
    assert.match(html, /role="status" aria-atomic="true">Hoa has 1 card left\.<\/span>/);
    assert.doesNotMatch(html, /1 cards left|data-rival-reaction="bomb"/);
  }
  for (const currentCombination of [null, single]) {
    const html = table(actor, { currentCombination, lastPlayedBy: 'me', currentPlayerId: 'actor' });
    assert.match(html, /Hoa has 1 card left\./);
    assert.doesNotMatch(html, /rival-reaction|rival-quip/);
  }
});

test('matching multiplayer names, strangers, inactive and finished seats never get solo cues', () => {
  const actor = player('actor', 'Minh', { handSize: 1 });
  for (const html of [
    table(actor, { solo: false }),
    table(actor, { solo: undefined }),
    table({ ...actor, name: 'Guest' }),
    table({ ...actor, isActive: false }),
    table({ ...actor, finishPosition: 1 }),
    table({ ...actor, handSize: 0 }),
  ]) {
    assert.doesNotMatch(html, /rival-reaction|rival-quip|data-last-card|has 1 card left/);
  }
  assert.match(table(actor, { solo: false }), /aria-label="1 card left"/);
});

test('ordinary plays, empty leads, passes, locks and other players’ bombs stay quiet', () => {
  const actor = player('actor', 'Tuan', { handSize: 2 });
  for (const html of [
    table(actor, { currentCombination: single }),
    table(actor, { currentCombination: null, currentPlayerId: 'actor' }),
    table({ ...actor, hasPassed: true }),
    table({ ...actor, isLocked: true }),
    table(actor, { lastPlayedBy: 'me' }),
    table(actor, { lastPlayedBy: null }),
  ]) {
    assert.doesNotMatch(html, /rival-reaction|rival-quip|data-last-card|has 1 card left/);
  }
});
