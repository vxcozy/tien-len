import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { GameScreen } from '../src/components/game/game-screen';
import { CardGrid } from '../src/components/card/card-grid';
import { useGameStore } from '../src/stores/game-store';

function renderMatch() {
  const game = useGameStore.getState();
  return renderToStaticMarkup(
    <GameScreen state={game.clientState!} actions={game} onExit={() => {}} />
  );
}

test('the shared table exposes the hand and distinguishes legal and illegal openings', t => {
  // Deal in order so the local player holds 3♠.
  t.mock.method(Math, 'random', () => 0.99999);
  t.after(() => useGameStore.setState(useGameStore.getInitialState(), true));
  const game = useGameStore.getState();
  game.startSinglePlayer();
  const opening = renderMatch();
  assert.match(opening, /class="match" data-theme="harbor"/);
  assert.equal(opening.match(/data-back="ruby"/g)?.length, 4);
  assert.match(opening, /role="switch" aria-label="Game sounds" aria-checked="true"/);
  assert.equal(opening.match(/data-hand-card=/g)?.length, 13);
  assert.equal(opening.match(/class="deal-back"/g)?.length, 3);
  assert.equal(opening.match(/aria-pressed="false"/g)?.length, 13);
  assert.match(opening, /aria-label="Grid view"/);
  assert.match(opening, /<button[^>]*aria-label="Play history"[^>]*aria-haspopup="dialog"/);
  assert.match(opening, /<dialog[^>]*aria-label="Play history"[^>]*>[\s\S]*?<form method="dialog"><button[^>]*aria-label="Close"/);
  assert.match(opening, /No cards played yet/);
  assert.match(opening, /Include the 3♠/);
  assert.match(opening, />Hint<\/button>/);
  assert.match(opening, /<button[^>]*disabled[^>]*>Pass<\/button>/);
  assert.doesNotMatch(opening, /card-back-pattern/);

  game.toggleCard('4s');
  assert.match(renderMatch(), /<button[^>]*disabled[^>]*>Play 1<\/button>/);
  game.clearSelection();
  game.toggleCard('3s');
  const selected = renderMatch();
  assert.match(selected, />Clear<\/button>/);
  assert.match(selected, /<button[^>]*aria-label="3 of spades"[^>]*aria-pressed="true"/);
  assert.match(selected, /<button[^>]*>Play 1<\/button>/);
  assert.doesNotMatch(selected, /<button[^>]*disabled[^>]*>Play 1<\/button>/);
});

test('grid and fan use the same card selection and keep the grid locked between turns', t => {
  t.mock.method(Math, 'random', () => 0.99999);
  t.after(() => useGameStore.setState(useGameStore.getInitialState(), true));
  const game = useGameStore.getState();
  game.startSinglePlayer();
  game.toggleCard('3s');
  game.sortMyHand();
  const { clientState, selectedCardIds } = useGameStore.getState();
  const hand = { cards: clientState!.myHand, selectedCardIds, onToggleSelect: game.toggleCard };
  const grid = renderToStaticMarkup(<CardGrid {...hand} />);
  assert.equal(grid.match(/data-hand-card=/g)?.length, 13);
  const labels = (html: string) => [...html.matchAll(/aria-label="([^"]+ of [^"]+)"/g)].map(match => match[1]);
  assert.equal(labels(grid).length, 13);
  assert.deepEqual(labels(grid), labels(renderMatch()));
  for (const html of [grid, renderMatch()]) {
    assert.match(html, /aria-label="3 of spades" aria-pressed="true"/);
    assert.equal(html.match(/aria-pressed="true"/g)?.length, 1);
  }
  assert.doesNotMatch(grid, /disabled=/);
  const locked = renderToStaticMarkup(<CardGrid {...hand} disabled />);
  assert.equal(locked.match(/<button[^>]*disabled=/g)?.length, 13);
});
