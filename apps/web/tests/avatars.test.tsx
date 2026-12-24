import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { createDeck, detectCombination } from '@tienlen/engine';
import type { PlayerState } from '@tienlen/shared';
import { Avatar } from '../src/components/game/avatar';
import { PokerTable } from '../src/components/game/poker-table';

function player(name: string, overrides: Partial<PlayerState> = {}): PlayerState {
  return {
    id: name, name, handSize: 8, isActive: true, hasPassed: false,
    finishPosition: null, isLocked: false, ...overrides,
  };
}

function combination(...ids: string[]) {
  const play = detectCombination(createDeck().filter(card => ids.includes(card.id)));
  assert.ok(play);
  return play;
}

function table(overrides: Partial<Parameters<typeof PokerTable>[0]> = {}) {
  return renderToStaticMarkup(
    <PokerTable players={[player('You'), player('Minh'), player('Linh'), player('Duc')]}
      currentPlayerId="Minh" myPlayerId="You" currentCombination={null} lastPlayedBy={null}
      {...overrides} />
  );
}

function moods(html: string) {
  return Object.fromEntries(html.split('data-seat="').slice(1).map(seat => [
    seat.split('"')[0], seat.match(/data-mood="([^"]+)"/)?.[1],
  ]));
}

test('solo portraits are distinct, decorative and stable from table to standings', () => {
  const names = ['You', 'Minh', 'Linh', 'Duc', 'Hoa', 'Tuan', 'Mai', 'Nam'];
  const animals = names.map(name => {
    const face = renderToStaticMarkup(<Avatar name={name} size="sm" />);
    assert.match(face, /aria-hidden="true"/);
    assert.match(face, /width="44" height="44"/);
    assert.match(face, /data-mood="idle"/);
    return face.match(/data-animal="([^"]+)"/)?.[1];
  });
  assert.deepEqual(animals, ['pig', 'cat', 'panda', 'fox', 'rabbit', 'seal', 'otter', 'puppy']);
  const idle = renderToStaticMarkup(<Avatar name="Đan" />);
  const happy = renderToStaticMarkup(<Avatar name="Đan" mood="happy" />);
  assert.match(happy, /data-mood="happy"/);
  assert.equal(idle.match(/data-animal="\w+"/)?.[0], happy.match(/data-animal="\w+"/)?.[0]);
  assert.notEqual(idle.slice(idle.indexOf('>')), happy.slice(happy.indexOf('>')));
});

test('only the leader winks on an empty table and an ordinary play causes no alerts', () => {
  const html = table();
  assert.deepEqual(moods(html), { Minh: 'leading', Linh: 'idle', Duc: 'idle' });
  assert.equal(html.match(/class="deal-back"/g)?.length, 3);
  assert.match(html, /data-seat="Minh" aria-current="true"/);
  assert.deepEqual(moods(table({ currentCombination: combination('3s'), lastPlayedBy: 'You' })),
    { Minh: 'idle', Linh: 'idle', Duc: 'idle' });
});

test('only the responder worries about the local last card and one-card opponents shine', () => {
  const play = { currentCombination: combination('3s'), lastPlayedBy: 'You' };
  assert.deepEqual(moods(table({ ...play, myHandSize: 1 })),
    { Minh: 'worried', Linh: 'idle', Duc: 'idle' });
  const players = [player('Linh', { handSize: 1 }), player('You', { handSize: 1 }), player('Minh')];
  assert.deepEqual(moods(table({ ...play, players })), { Minh: 'worried', Linh: 'last-card' });
  assert.deepEqual(moods(table({ ...play, players, myHandSize: 0 })), { Minh: 'idle', Linh: 'last-card' });
});

test('every bomb shocks responders, never its owner or a player who passed', () => {
  const players = [player('You'), player('Minh'), player('Linh', { hasPassed: true }), player('Duc')];
  for (const currentCombination of [
    combination('3s', '3c', '3d', '3h'),
    combination('3s', '3c', '4s', '4c', '5s', '5c'),
    combination('3s', '3c', '4s', '4c', '5s', '5c', '6s', '6c'),
  ]) {
    const html = table({ players, currentCombination, lastPlayedBy: 'Duc' });
    assert.deepEqual(moods(html), { Minh: 'shocked', Linh: 'passed', Duc: 'leading' });
    assert.match(html, />Passed</);
  }
});

test('finishing overrides a reaction and inactive seats stay quiet during a bomb', () => {
  const players = [player('You'), player('Minh'),
    player('Linh', { finishPosition: 1, isActive: false, handSize: 0 }),
    player('Duc', { isActive: false, handSize: 1 })];
  const html = table({ players, currentCombination: combination('3s', '3c', '3d', '3h'), lastPlayedBy: 'You' });
  assert.deepEqual(moods(html), { Minh: 'shocked', Linh: 'happy', Duc: 'idle' });
  assert.match(html, />#1</);
  assert.doesNotMatch(html, /aria-label="0 cards left"/);
});
