import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { DEFAULT_GAME_SETTINGS, type ClientGameState, type RoomState } from '@tienlen/shared';
import { Standings } from '../src/components/game/standings';
import { Confetti } from '../src/components/game/confetti';
import { newCollection } from '../src/lib/collection';

function finishedGame(myPlayerId: string, winnerName: string): ClientGameState {
  const finishOrder = ['b', 'c', 'a'];
  return {
    phase: 'gameEnd',
    myPlayerId,
    players: Object.entries({ a: 'Mai', b: winnerName, c: 'Linh' }).map(([id, name]) => ({
      id, name, handSize: id === 'a' ? 2 : 0, isActive: false, hasPassed: false,
      finishPosition: finishOrder.indexOf(id) + 1, isLocked: false,
    })),
    finishOrder,
    currentPlayerIndex: 2,
    myHand: [],
    currentCombination: null,
    lastPlayedBy: 'c',
    passedPlayerIds: [],
    isFirstGame: true,
    isFirstTurnOfGame: false,
    turnHistory: [],
    settings: DEFAULT_GAME_SETTINGS,
    lockedPlayerIds: [],
  };
}

test('both partners see the champion, final score and mutual replay controls', () => {
  const state = finishedGame('a', 'Bảo');
  state.players = state.players.filter(p => p.id !== 'c');
  state.finishOrder = ['b', 'a'];
  state.matchId = 'final';
  state.settings = { ...state.settings, tableForTwo: true, bestOf: 3 };
  state.dateNight = { bestOf: 3, winners: ['a', 'b', 'b'], champion: 'b', interrupted: false };
  const room: RoomState = {
    code: 'ABC234', hostId: 'b', isGameInProgress: false, settings: state.settings,
    players: state.players.map(p => ({ ...p, isHost: p.id === 'b', isReady: false, isConnected: true })),
  };
  const render = () => renderToStaticMarkup(
    <Standings state={state} room={room} connected alert={null} onReplay={() => {}} onExit={() => {}} />
  );
  const html = render();
  assert.match(html, /Date Night Champion/);
  assert.match(html, /Bảo<\/bdi> takes the series/);
  assert.match(html, /2–1 against/);
  assert.match(html, /New series/);
  assert.match(html, /love-fireworks/);
  room.rematchOffer = { matchId: 'final', playerId: 'b' };
  assert.match(render(), /Bảo is ready/);
  state.myPlayerId = 'b';
  assert.match(render(), /Cancel request/);
  room.players.find(p => p.id === 'a')!.isConnected = false;
  assert.match(render(), /Waiting for your partner to reconnect/);
  room.players = room.players.filter(p => p.id === 'b');
  assert.match(render(), /Invite someone new/);
});

function controls(html: string) {
  return Array.from(html.matchAll(/<button\b([^>]*)>([^<]+)<\/button>/g), ([, attrs, label]) => ({
    label, disabled: /\bdisabled\b/.test(attrs),
  }));
}

function ranks(html: string) {
  return Array.from(html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g), ([, row]) => row.replace(/<[^>]*>/g, ''));
}

test('the Moonlit Harbor celebration is reserved for the player who wins at that table', () => {
  const profile = newCollection('2026-12-25');
  const render = (id: string) => renderToStaticMarkup(<Standings state={finishedGame(id, 'Mai')}
    profile={profile} connected alert={null} onExit={() => {}} />);
  assert.doesNotMatch(render('b'), /love-fireworks/);
  profile.moonlitGift = true;
  profile.equipped.theme = 'moonlit';
  assert.match(render('b'), /love-fireworks/);
  assert.doesNotMatch(render('a'), /love-fireworks/);
});

test('confetti keeps a varied, repeatable layout and respects the requested count', () => {
  const render = (count: number) => renderToStaticMarkup(<Confetti active count={count} />);
  const layout = render(12);
  const positions = [...layout.matchAll(/left:([\d.]+)%/g)].map(match => Number(match[1]));
  assert.equal(positions.length, 12);
  assert.equal(new Set(positions).size, 12);
  assert.ok(positions.every(x => x >= 5 && x <= 95));
  assert.equal(render(12), layout);
  assert.equal(render(3).match(/left:/g)?.length, 3);
  assert.equal(renderToStaticMarkup(<Confetti active={false} />), '');
});

test('solo win ranks players in finish order, with one local name and both actions enabled', () => {
  const html = renderToStaticMarkup(
    <Standings state={finishedGame('b', 'You')} connected alert={null} onReplay={() => {}} onExit={() => {}} />
  );
  assert.match(html, /<h1[^>]*>You Won!<\/h1>/);
  // Wait for the device motion preference before mounting confetti.
  assert.doesNotMatch(html, /class="celebration /);
  assert.match(html, /<ol[^>]*aria-label="Final standings"/);
  assert.deepEqual(ranks(html), ['#1You', '#2Linh', '#3Mai']);
  assert.deepEqual(controls(html), [
    { label: 'Play Again', disabled: false },
    { label: 'Back to home', disabled: false },
  ]);
});

test('a losing guest sees the winner, their own place, and only the room exit', () => {
  const html = renderToStaticMarkup(
    <Standings state={finishedGame('c', 'Minh')} code="ABCD" connected alert={null} onExit={() => {}} />
  );
  assert.match(html, /<h1[^>]*>Game Over<\/h1>/);
  const header = html.match(/<header>([\s\S]*?)<\/header>/)?.[1] ?? '';
  assert.match(header, /data-mood="happy"/);
  assert.match(header, />Winner<\/span><bdi[^>]*>Minh<\/bdi>/);
  assert.deepEqual(ranks(html), ['#1Minh', '#2Linh(you)', '#3Mai']);
  assert.match(html, /role="status">Waiting for the host to start a rematch\.<\/p>/);
  assert.doesNotMatch(html, /Play Again/);
  assert.deepEqual(controls(html), [{ label: 'Leave Room', disabled: false }]);
});

test('a disconnected host can leave while replay is disabled, then replay after reconnecting', () => {
  const state = finishedGame('a', 'Minh');
  function render(connected: boolean) {
    return renderToStaticMarkup(
      <Standings state={state} code="ABCD" connected={connected} onReplay={() => {}} onExit={() => {}}
        alert={!connected && <p role="alert">Reconnecting…</p>} />
    );
  }
  const offline = render(false);
  assert.match(offline, /role="alert">Reconnecting…<\/p>/);
  assert.deepEqual(controls(offline), [
    { label: 'Play Again', disabled: true },
    { label: 'Leave Room', disabled: false },
  ]);
  const online = render(true);
  assert.doesNotMatch(online, /Reconnecting…|Waiting for the host/);
  assert.deepEqual(controls(online), [
    { label: 'Play Again', disabled: false },
    { label: 'Leave Room', disabled: false },
  ]);
});

test('a winning guest keeps their full escaped name and still cannot start a rematch', () => {
  const name = 'NguyễnThịÁnhTrăng<3&Friends';
  const html = renderToStaticMarkup(
    <Standings state={finishedGame('b', name)} code="ABCD" connected alert={null} onExit={() => {}} />
  );
  assert.match(html, /<h1[^>]*>You Won!<\/h1>/);
  assert.equal(html.match(/>NguyễnThịÁnhTrăng&lt;3&amp;Friends<\/bdi>/g)?.length, 2);
  assert.equal(html.match(/\(you\)/g)?.length, 1);
  assert.deepEqual(controls(html), [{ label: 'Leave Room', disabled: false }]);
});
