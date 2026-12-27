import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { GameScreen } from '../src/components/game/game-screen';
import { CardGrid } from '../src/components/card/card-grid';
import { matchesSwipe, swipeChanges, type Swipe } from '../src/components/card/card-swipe';
import { GameControls } from '../src/components/game/game-controls';
import { useGameStore } from '../src/stores/game-store';

function renderMatch() {
  const game = useGameStore.getState();
  return renderToStaticMarkup(
    <GameScreen state={game.clientState!} actions={game} onExit={() => {}} />
  );
}

function phoneSwipe(start: number, selected: string[] = []): Swipe {
  const cards = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'] as const;
  const bounds = cards.map((_, index) => {
    const top = index < 7 ? 0 : 56;
    const left = (index < 7 ? 6 : 28) + index % 7 * 44;
    return { left, right: left + 44, top, bottom: top + 56 };
  });
  return {
    cards: cards.map(rank => ({ rank, suit: 'spades', id: rank + 's' })),
    bounds, pointerId: 1, captureOwner: new EventTarget(), x: bounds[start].left + 22, start,
    selected: new Set(selected), dragging: false,
  };
}

test('a child losing touch capture to the button leaves taps and swipes active', () => {
  const swipe = phoneSwipe(0);
  const face = new EventTarget();
  const lost = { pointerId: swipe.pointerId, type: 'lostpointercapture', target: face };
  assert.equal(matchesSwipe(swipe, lost), false);
  assert.equal(matchesSwipe(swipe, { ...lost, type: 'pointermove', target: swipe.captureOwner }), true);
  assert.equal(matchesSwipe(swipe, { ...lost, type: 'pointerup', target: swipe.captureOwner }), true);
  assert.equal(matchesSwipe(swipe, { ...lost, target: swipe.captureOwner }), true);
  assert.equal(matchesSwipe(swipe, { ...lost, type: 'pointercancel' }), true);
  assert.equal(matchesSwipe(swipe, { ...lost, target: swipe.captureOwner, pointerId: 2 }), false);
});

test('a swipe previews every crossed card, reverses and cancels outside its row', () => {
  const swipe = phoneSwipe(3, ['3s', '7s']);
  assert.equal(swipeChanges(swipe, swipe.x + 8, 20), null);
  assert.equal(swipeChanges(swipe, swipe.x + 16, 20), null);
  assert.deepEqual(swipeChanges(swipe, 305, 20), ['6s', '8s', '9s']);
  swipe.dragging = true;
  assert.deepEqual(swipeChanges(swipe, swipe.x, 20), ['6s']);
  assert.deepEqual(swipeChanges(swipe, 10, 20), ['4s', '5s', '6s']);
  assert.deepEqual(swipeChanges(swipe, 10, 60), []);
  assert.deepEqual(swipeChanges(swipe, 318, 20), []);
  assert.deepEqual([...swipe.selected], ['3s', '7s']);
});

test('small movements keep a tap inside the row but cancel a release past its edge', () => {
  const swipe = phoneSwipe(0);
  swipe.x = 8;
  assert.equal(swipeChanges(swipe, 6, 24), null);
  assert.deepEqual(swipeChanges(swipe, 5, 24), []);
  swipe.x = 49;
  assert.equal(swipeChanges(swipe, 52, 24), null);
  assert.deepEqual(swipeChanges(swipe, 59, 24), ['3s', '4s']);
});

test('swiping from a selected card removes only selected cards on the centered lower row', () => {
  const swipe = phoneSwipe(12, ['3s', '10s', 'Qs', '2s']);
  assert.deepEqual(swipeChanges(swipe, 29, 80), ['10s', 'Qs', '2s']);
  assert.deepEqual(swipeChanges(swipe, 27, 80), []);
  assert.deepEqual(swipeChanges(swipe, 275, 35), []);
});

test('a legal swipe primes an opening straight but does not submit it', t => {
  t.mock.method(Math, 'random', () => 0.99999);
  t.after(() => useGameStore.setState(useGameStore.getInitialState(), true));
  const game = useGameStore.getState();
  game.startSinglePlayer();
  const swipe = phoneSwipe(0);
  swipe.cards = useGameStore.getState().clientState!.myHand;
  const changes = swipeChanges(swipe, 115, 15);
  assert.deepEqual(changes, ['3s', '4s', '5s']);
  game.toggleCards(changes);
  assert.equal(game.canPlaySelection(), true);
  assert.equal(useGameStore.getState().clientState!.myHand.length, 13);
  assert.equal(useGameStore.getState().clientState!.turnHistory.length, 0);
  game.clearSelection();
  assert.equal(useGameStore.getState().selectedCardIds.size, 0);
});

test('multiplayer offers Clear for an invalid selection without Solo hints', () => {
  const noop = () => {};
  const controls = (selectedCount: number) => renderToStaticMarkup(
    <GameControls grid isMyTurn canPlay={false} canPass opening={false}
      selectedCount={selectedCount} selectedCombination={null}
      onSwitchView={noop} onPlay={noop} onPass={noop} onSort={noop} onClear={noop} />
  );
  assert.match(controls(0), /<button[^>]*disabled[^>]*>Clear</);
  assert.match(controls(2), /<button class="btn-utility">Clear</);
  assert.match(controls(2), /<button[^>]*disabled[^>]*>Play 2</);
  assert.doesNotMatch(controls(2), />Hint</);
});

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

test('Table for Two borrows the Moonlit set only for that room', t => {
  t.mock.method(Math, 'random', () => 0.99999);
  t.after(() => useGameStore.setState(useGameStore.getInitialState(), true));
  useGameStore.getState().startSinglePlayer(2);
  const game = useGameStore.getState();
  const state = game.clientState!;
  const table = { ...state, settings: { ...state.settings, tableForTwo: true, maxPlayers: 2 } };
  const html = renderToStaticMarkup(<GameScreen code="ABC234" state={table} actions={game} onExit={() => {}} />);
  assert.match(html, /data-theme="moonlit"/);
  assert.match(html, /data-back="moonlit"/);
  assert.match(html, /Send a reaction/);
  for (const label of ['Laugh', 'Tease', 'Clap']) assert.ok(html.includes(label));
  const date = { ...table, dateNight: { bestOf: 3 as const, winners: [state.myPlayerId], interrupted: false } };
  const point = renderToStaticMarkup(<GameScreen code="ABC234" state={date} actions={game} onExit={() => {}} />);
  assert.match(point, /Match point/);
  assert.match(point, /You 1,/);
  assert.doesNotMatch(renderMatch(), /Send a reaction|Match point/);
  assert.ok(html.includes(`aria-label="Send a heart to ${state.players.find(p => p.id !== state.myPlayerId)!.name}"`));
  assert.doesNotMatch(renderMatch(), /Send a heart/);
  const offline = renderToStaticMarkup(
    <GameScreen code="ABC234" state={table} actions={game} connected={false} onExit={() => {}} />
  );
  assert.doesNotMatch(offline, /Send a heart/);
  assert.match(renderMatch(), /data-theme="harbor"/);
  assert.match(renderMatch(), /data-back="ruby"/);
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
