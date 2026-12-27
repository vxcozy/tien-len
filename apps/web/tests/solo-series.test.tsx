import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { GameScreen } from '../src/components/game/game-screen';
import { DifficultyPicker } from '../src/components/game/solo-series';
import { drawRivals, levels, newSeries, rivalFor, scoreGame } from '../src/lib/rivalries';
import { useGameStore as store } from '../src/stores/game-store';

const state = store.getState;
test.afterEach(() => {
  state().exitSinglePlayer();
  store.setState(store.getInitialState(), true);
});

function table() {
  const game = state();
  return renderToStaticMarkup(
    <GameScreen state={game.clientState!} actions={game} onReplay={game.rematch}
      onExit={game.exitSinglePlayer}
      solo={{ difficulty: game.difficulty, series: game.series, newRivals: game.startSinglePlayer }} />
  );
}

test('each difficulty is selectable before a game and stays fixed during the series', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const level of ['relaxed', 'classic', 'expert'] as const) {
    state().setDifficulty(level);
    const menu = renderToStaticMarkup(<DifficultyPicker value={state().difficulty} onChange={state().setDifficulty} />);
    assert.match(menu, /aria-label="Solo difficulty"/);
    assert.match(menu, /<dialog[^>]*aria-label="Solo difficulty"/);
    assert.equal(menu.match(/aria-pressed="true"/g)?.length, 1);
    assert.ok(menu.includes(`value="${level}" aria-pressed="true"`));
    assert.ok(menu.includes(`<strong>${levels[level]}</strong>`));
    state().startSinglePlayer();
    state().setDifficulty(level === 'classic' ? 'expert' : 'classic');
    assert.equal(state().difficulty, level);
    const html = table();
    assert.match(html, /aria-label="Rivals and scores"/);
    assert.ok(html.includes(`<strong>${levels[level]}</strong>`));
    assert.match(html, /Game 1/);
    assert.equal(html.match(/>0 wins</g)?.length, 4);
    const rivals = state().clientState!.players.slice(1).map(p => rivalFor(p.name)!);
    assert.equal(new Set(rivals.map(r => r.style)).size, 3);
    for (const rival of rivals) assert.ok(html.includes(rival.tell));
    state().exitSinglePlayer();
  }
  assert.equal(new Set(drawRivals(7)).size, 7);
});

test('a rematch keeps seats and scores, lets the winner lead, and ends a streak on defeat', t => {
  // Ordered deck. The opening player has spades and the next has clubs.
  t.mock.method(Math, 'random', () => 0.99999);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const tick = () => t.mock.timers.tick(1400);
  function playHint() {
    assert.ok(state().selectHint());
    assert.ok(state().canPlaySelection());
    state().playSelected();
  }
  state().startSinglePlayer(2);
  const opening = state().clientState!;
  state().rematch();
  assert.equal(state().clientState, opening);
  playHint();
  tick();
  state().pass();
  tick();
  const first = state().clientState!;
  assert.equal(first.phase, 'gameEnd');
  assert.equal(first.finishOrder[0], 'ai0');
  assert.deepEqual(state().series.wins, { ai0: 1 });
  const series = state().series;
  assert.equal(scoreGame(series, first), series);
  const opponent = opening.players[1].name;
  assert.ok(table().includes(`Rematch ${opponent}`));
  state().rematch();
  const second = state().clientState!;
  assert.notEqual(second.matchId, first.matchId);
  assert.deepEqual(second.players.map(p => p.name), [opponent, 'You']);
  assert.equal(second.players[second.currentPlayerIndex].id, 'ai0');
  assert.equal(second.isFirstTurnOfGame, false);
  assert.equal(second.turnHistory.length, 0);
  assert.equal(state().selectedCardIds.size, 0);
  assert.equal(state().series, series);
  tick();
  state().pass();
  tick();
  assert.equal(state().series.streak, 2);
  assert.match(table(), /2 in a row/);
  assert.match(table(), /2 wins/);

  state().rematch();
  tick();
  playHint();
  tick();
  playHint();
  assert.equal(state().clientState!.phase, 'gameEnd');
  assert.deepEqual(state().series.wins, { ai0: 2, human: 1 });
  assert.equal(state().series.streak, 1);
  assert.equal(state().series.games, 3);
  assert.match(table(), /Defend your win/);
  assert.ok(table().includes(`You ended ${opponent}’s 2-game streak!`));
  assert.doesNotMatch(table(), /in a row/);
  state().rematch();
  assert.ok(state().isMyTurn());
  state().startSinglePlayer(2);
  assert.notEqual(state().clientState!.players[1].name, opponent);
  assert.deepEqual(state().series, newSeries());
  assert.equal(state().clientState!.isFirstGame, true);
});

test('skip is only available after going out and simulates the same final places as watching', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  // After three rival draws, swap A♥ and 2♥ into the human's spade run.
  let draws = 0;
  t.mock.method(Math, 'random', () => {
    draws++;
    if (draws === 4) return 12.5 / 52;
    if (draws === 5) return 11.5 / 51;
    return 0.99999;
  });
  function playOut(skip: boolean) {
    draws = 0;
    state().startSinglePlayer();
    state().finishTable();
    assert.equal(state().clientState!.turnHistory.length, 0);
    assert.doesNotMatch(table(), /Skip to results/);
    assert.ok(state().selectHint());
    state().playSelected();
    for (let i = 0; i < 3; i++) t.mock.timers.tick(1500);
    assert.ok(state().selectHint());
    state().playSelected();
    assert.deepEqual(state().clientState!.finishOrder, ['human']);
    assert.match(table(), /Skip to results/);
    assert.equal(state().series.games, 0);
    if (skip) state().finishTable();
    else {
      for (let turn = 0; turn < 160 && state().clientState!.phase === 'playing'; turn++) {
        t.mock.timers.tick(1500);
      }
    }
    assert.equal(state().clientState!.phase, 'gameEnd');
    state().finishTable();
    t.mock.timers.tick(1500);
    assert.equal(state().series.games, 1);
    assert.equal(state().series.wins.human, 1);
    const order = state().clientState!.finishOrder;
    state().exitSinglePlayer();
    return order;
  }
  assert.deepEqual(playOut(true), playOut(false));
});

test('full four-seat games at each difficulty produce one score and keep the same neighbors on replay', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let seed = 94;
  t.mock.method(Math, 'random', () => ((seed = (seed * 16807) % 2147483647) / 2147483647));
  for (const difficulty of ['relaxed', 'classic', 'expert'] as const) {
    state().setDifficulty(difficulty);
    state().startSinglePlayer();
    for (let step = 0; step < 240 && state().clientState!.phase === 'playing'; step++) {
      if (state().isMyTurn()) {
        if (state().selectHint()) state().playSelected();
        else {
          assert.ok(state().canPass());
          state().pass();
        }
      } else t.mock.timers.tick(1500);
    }
    const result = state().clientState!;
    assert.equal(result.phase, 'gameEnd', difficulty);
    assert.equal(new Set(result.finishOrder).size, 4);
    const winner = result.finishOrder[0];
    assert.deepEqual(state().series.wins, { [winner]: 1 });
    state().rematch();
    const next = state().clientState!;
    const start = result.players.findIndex(p => p.id === winner);
    assert.equal(next.players[next.currentPlayerIndex].id, winner);
    assert.deepEqual(next.players.map(p => p.name), result.players.map((_, i) => result.players[(i + start) % 4].name));
    state().exitSinglePlayer();
    assert.deepEqual(state().series, newSeries());
  }
});
