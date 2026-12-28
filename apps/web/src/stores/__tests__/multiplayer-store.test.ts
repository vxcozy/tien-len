import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import type { Socket } from 'socket.io-client';
import { DEFAULT_GAME_SETTINGS, type ClientGameState, type RoomState } from '@tienlen/shared';
import { gameServerUrl } from '../../lib/socket';
import { createMultiplayerStore } from '../multiplayer-store';

const session = { userId: 'me', name: 'Me', token: 'unit-test' };
const room: RoomState = {
  code: 'ABC123', hostId: 'me', settings: DEFAULT_GAME_SETTINGS, isGameInProgress: false,
  players: ['me', 'other'].map(id => ({ id, name: id, isHost: id === 'me', isReady: false, isConnected: true })),
};
const game: ClientGameState = {
  settings: DEFAULT_GAME_SETTINGS, myPlayerId: 'me', phase: 'playing',
  players: room.players.map(p => ({
    ...p, handSize: 2, isActive: true, hasPassed: false, finishPosition: null, isLocked: false,
  })),
  currentPlayerIndex: 0, currentCombination: null, isFirstGame: true, isFirstTurnOfGame: true,
  lastPlayedBy: null, passedPlayerIds: [], turnHistory: [], finishOrder: [], lockedPlayerIds: [],
  myHand: [{ rank: '3', suit: 'spades', id: '3s' }, { rank: '4', suit: 'clubs', id: '4c' }],
};

// Drive the store's socket callbacks locally. No network or server is involved.
class TestSocket extends EventEmitter {
  io = new EventEmitter();
  connected = false;
  active = true;
  sent: Array<[string, object]> = [];
  connect() { this.connected = true; this.emit('connect'); }
  disconnect() { this.connected = false; }
  timeout(ms: number) {
    assert.ok(ms > 0 && ms <= 10000);
    return this;
  }
  async emitWithAck(event: string, data: object): Promise<{ success: boolean; room: RoomState } | { error: string }> {
    this.sent.push([event, data]);
    return { success: true, room };
  }
}

function setup() {
  const socket = new TestSocket();
  const store = createMultiplayerStore(async () => session, () => socket as unknown as Socket);
  return { socket, state: store.getState, store };
}

test('a deployed game never sends a guest session to the player’s localhost', () => {
  const origin = 'https://cards.example';
  for (const url of [undefined, ' ', 'http://localhost:3001', 'https://127.0.0.1', 'https://[::1]']) {
    assert.throws(() => gameServerUrl(url, origin), /Multiplayer is unavailable/);
  }
  assert.equal(gameServerUrl(' https://game.example ', origin), 'https://game.example');
  assert.equal(gameServerUrl('/', origin), origin);
  assert.equal(gameServerUrl(undefined, 'http://localhost:3000'), 'http://localhost:3001');
});

test('reconnecting a search cancels just the previous socket before retry', async () => {
  const { socket, state } = setup();
  const cancels: object[] = [];
  socket.on('quick_cancel', data => cancels.push(data));
  Object.assign(socket, { id: 'before' });
  await state().connect();
  await state().findMatch('Mai', 25);
  socket.emit('quick_waiting', 1);
  socket.disconnect();
  socket.emit('disconnect');
  assert.equal(state().waiting, 0);
  Object.assign(socket, { id: 'after' });
  socket.connect();
  assert.deepEqual(cancels, [{ previousSocketId: 'before' }]);
  await state().findMatch('Mai');
  assert.deepEqual(socket.sent.at(-1), ['quick_join', { name: 'Mai', stake: 0 }]);
});

test('an invitation keeps the session and sends an edited name only with the join', async () => {
  const socket = new TestSocket();
  const logins: Array<string | undefined> = [];
  const store = createMultiplayerStore(async name => {
    logins.push(name);
    return session;
  }, () => socket as unknown as Socket);
  const state = store.getState;
  assert.equal(await state().enterTableForTwo(room.code, '  Mai  '), room.code);
  assert.deepEqual(logins, [undefined]);
  assert.equal(state().userId, session.userId);
  assert.deepEqual(socket.sent[0], ['join_room', { code: room.code, tableForTwo: true, playerName: 'Mai' }]);

  // The socket may have already restored the seat before the invite is submitted.
  socket.emit('room_updated', { ...room, settings: { ...room.settings, tableForTwo: true } });
  assert.equal(await state().enterTableForTwo(room.code, 'Linh'), room.code);
  assert.deepEqual(logins, [undefined]);
  assert.deepEqual(socket.sent[1], ['join_room', { code: room.code, tableForTwo: true, playerName: 'Linh' }]);
  assert.equal(await state().enterTableForTwo(room.code, '  '), room.code);
  assert.deepEqual(socket.sent[2], ['join_room', { code: room.code, tableForTwo: true, playerName: undefined }]);
});

test('an invite submitted during reconnect replaces the automatic join and keeps its name', async () => {
  const { state, socket } = setup();
  await state().enterTableForTwo(room.code, 'Mai');
  socket.disconnect();
  socket.emit('disconnect');
  const pending = state().enterTableForTwo(room.code, 'Linh');
  socket.emit('connect_error', new Error('transport unavailable'));
  assert.equal(socket.sent.length, 1);
  socket.connect();
  assert.equal(await pending, room.code);
  assert.deepEqual(socket.sent.slice(1), [
    ['join_room', { code: room.code, tableForTwo: true, playerName: 'Linh' }],
  ]);
  assert.equal(state().error, null);
});

test('a late reconnect gives the hand its full recovery window before joining', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { state, socket } = setup();
  await state().enterTableForTwo(room.code, 'Mai');
  socket.emit('game_started', game);
  socket.disconnect();
  socket.emit('disconnect');
  const pending = state().enterTableForTwo(room.code, 'Linh');
  t.mock.timers.tick(15999);
  socket.connect();
  t.mock.timers.tick(7999);
  await Promise.resolve();
  assert.equal(state().socket, socket);
  assert.equal(state().isConnected, false);
  assert.equal(socket.sent.length, 1);
  socket.emit('game_state_updated', game);
  assert.equal(await pending, room.code);
  assert.equal(socket.sent.length, 2);
  assert.deepEqual(state().gameState?.myHand, game.myHand);
});

test('an invite submitted during hand restoration cannot extend its deadline', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { state, socket } = setup();
  await state().enterTableForTwo(room.code, 'Mai');
  socket.emit('game_started', game);
  socket.disconnect();
  socket.emit('disconnect');
  socket.connect();
  t.mock.timers.tick(7999);
  const pending = state().enterTableForTwo(room.code, 'Linh');
  t.mock.timers.tick(1);
  assert.equal(await pending, null);
  assert.equal(state().socket, null);
  assert.equal(socket.sent.length, 1);
});

test('leaving, reconnect failure or timeout cancels a pending invitation', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const cancel of ['leave', 'failed', 'timeout']) {
    const { state, socket } = setup();
    await state().connect();
    socket.disconnect();
    socket.emit('disconnect');
    const pending = state().enterTableForTwo(room.code, 'Mai');
    if (cancel === 'leave') state().disconnect();
    else if (cancel === 'failed') socket.io.emit('reconnect_failed');
    else t.mock.timers.tick(16000);
    assert.equal(await pending, null);
    if (cancel !== 'leave') assert.match(state().error!, /could not reconnect/i);
    socket.connect();
    assert.equal(socket.sent.length, 0);
    assert.equal(state().socket, null);
  }
});

test('Date Night requests and cancels the current hand only, then deals without a lobby reset', async () => {
  const { socket, state } = setup();
  await state().connect();
  await state().enterTableForTwo(undefined, undefined, 5);
  assert.deepEqual(socket.sent[0][1], { playerName: 'Me', settings: { tableForTwo: true, maxPlayers: 2, bestOf: 5 } });
  const dateNight = { bestOf: 5 as const, winners: ['me'], interrupted: false };
  socket.emit('game_started', { ...game, phase: 'gameEnd', matchId: 'one', dateNight });
  state().requestRematch();
  assert.deepEqual(socket.sent.at(-1), ['date_ready', { matchId: 'one', ready: true }]);
  socket.emit('room_updated', { ...room, rematchOffer: { matchId: 'one', playerId: 'me' } });
  state().requestRematch();
  assert.deepEqual(socket.sent.at(-1), ['date_ready', { matchId: 'one', ready: false }]);
  socket.emit('game_started', { ...game, matchId: 'two', dateNight });
  assert.equal(state().gameState?.matchId, 'two');
  assert.equal(state().roomCode, room.code);
  state().requestRematch();
  assert.equal(socket.sent.length, 3);
});

for (const cancel of [false, true]) {
  test(`a late Date Night ${cancel ? 'cancel timeout' : 'duplicate tap rejection'} cannot overwrite the next hand`, async () => {
    const { socket, state } = setup();
    await state().enterTableForTwo(undefined, undefined, 3);
    const dateNight = { bestOf: 3 as const, winners: ['me'], interrupted: false };
    socket.emit('game_started', { ...game, phase: 'gameEnd', matchId: 'one', dateNight });
    state().requestRematch();
    if (cancel) socket.emit('room_updated', { ...room, rematchOffer: { matchId: 'one', playerId: 'me' } });

    const late = Promise.withResolvers<{ error: string }>();
    socket.emitWithAck = (event, data) => {
      socket.sent.push([event, data]);
      return late.promise;
    };
    state().requestRematch();
    assert.deepEqual(socket.sent.at(-1), ['date_ready', { matchId: 'one', ready: !cancel }]);
    socket.emit('game_started', { ...game, matchId: 'two', dateNight });
    if (cancel) late.reject(new Error('operation has timed out'));
    else late.resolve({ error: 'Invalid rematch request' });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(state().gameState?.matchId, 'two');
    assert.equal(state().error, null);
  });
}

test('Date Night still reports a rematch failure on the same results screen', async () => {
  const { socket, state } = setup();
  await state().enterTableForTwo(undefined, undefined, 3);
  const dateNight = { bestOf: 3 as const, winners: ['me'], interrupted: false };
  socket.emit('game_started', { ...game, phase: 'gameEnd', matchId: 'one', dateNight });
  socket.emitWithAck = async () => ({ error: 'Both players must be connected' });
  state().requestRematch();
  socket.emit('room_updated', room);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(state().error, 'Both players must be connected');
});

test('gameEnd survives room updates, rematch returns to a fresh waiting room', async () => {
  const { socket, state, store } = setup();
  assert.equal(await state().connect(), true);
  assert.equal(await state().createRoom(), room.code);
  socket.emit('game_started', game);
  socket.emit('game_state_updated', { ...game, phase: 'gameEnd', finishOrder: ['me', 'other'] });
  socket.emit('game_ended', { finishOrder: ['me', 'other'] });
  socket.emit('room_updated', room);
  assert.equal(state().gameState?.phase, 'gameEnd');
  assert.equal(state().isMyTurn(), false);
  store.setState({ selectedCardIds: new Set(['3s']) });
  state().requestRematch();
  const waiting = { ...room, players: room.players.slice(0, 1) };
  socket.emit('rematch_started', waiting);
  assert.deepEqual(state().roomState, waiting);
  assert.equal(state().roomCode, room.code);
  assert.equal(state().gameState, null);
  assert.equal(state().selectedCardIds.size, 0);
  socket.emit('game_state_updated', game);
  state().toggleCard('3s');
  state().playSelected();
  state().pass();
  state().requestRematch();
  assert.equal(state().gameState, null);
  assert.equal(state().selectedCardIds.size, 0);
  assert.deepEqual(socket.sent.map(([event]) => event), ['create_room', 'request_rematch']);
  socket.emit('game_started', game);
  assert.equal(state().isMyTurn(), true);
});

test('a multiplayer swipe updates once, ignores stale cards and never sends a move', async () => {
  const { socket, state, store } = setup();
  await state().connect();
  await state().joinRoom(room.code);
  socket.emit('game_started', game);
  const updates: string[][] = [];
  const unsubscribe = store.subscribe(next => updates.push([...next.selectedCardIds]));
  state().toggleCards(['3s', '4c']);
  state().toggleCards(['3s', '5d']);
  assert.deepEqual(updates, [['3s', '4c']]);
  assert.equal(state().canPlaySelection(), false);
  state().clearSelection();
  unsubscribe();
  assert.deepEqual(updates, [['3s', '4c'], []]);
  socket.emit('game_state_updated', { ...game, currentPlayerIndex: 1 });
  state().toggleCards(['3s', '4c']);
  assert.equal(state().selectedCardIds.size, 0);
  assert.deepEqual(socket.sent.map(([event]) => event), ['join_room']);
});

test('multiplayer validates 3s when required, including rematches, and sorts both ways', async () => {
  const { socket, state } = setup();
  await state().connect();
  await state().joinRoom('abc123');
  for (const isFirstGame of [true, false]) {
    socket.emit('game_started', { ...game, isFirstGame, settings: { ...game.settings, winnerLeads: false } });
    state().toggleCard('4c');
    assert.equal(state().canPlaySelection(), false);
    state().playSelected();
    state().clearSelection();
    state().toggleCard('3s');
    state().sortMyHand();
    assert.deepEqual(state().gameState?.myHand, [...game.myHand].reverse());
    assert.equal(state().canPlaySelection(), true);
    state().sortMyHand();
    assert.deepEqual(state().gameState?.myHand, game.myHand);
    state().playSelected();
  }
  assert.deepEqual(socket.sent.slice(1), [
    ['play_cards', { cardIds: ['3s'] }], ['play_cards', { cardIds: ['3s'] }],
  ]);
  socket.emit('game_state_updated', { ...game, isFirstTurnOfGame: false });
  state().toggleCard('4c');
  assert.equal(state().canPlaySelection(), true);
});

test('connect is shared, reconnect waits for the private snapshot, kick removes handlers', async () => {
  const { socket, state } = setup();
  const first = state().connect();
  assert.equal(state().connect(), first);
  await first;
  await state().connect();
  assert.equal(socket.listenerCount('room_updated'), 1);
  socket.emit('game_state_updated', game);
  socket.emit('room_updated', { ...room, isGameInProgress: true });
  assert.equal(await state().joinRoom(room.code), true);
  state().toggleCard('3s');
  socket.disconnect();
  socket.emit('disconnect');
  socket.connect();
  state().playSelected();
  assert.equal(state().isMyTurn(), false);
  socket.emit('game_state_updated', game);
  assert.equal(state().isMyTurn(), true);
  socket.emit('player_kicked', { playerId: session.userId });
  socket.emit('room_updated', room);
  socket.emit('game_started', game);
  assert.equal(state().roomState, null);
  assert.equal(state().gameState, null);
  assert.match(state().error!, /kicked/);
  assert.equal(socket.listenerCount('room_updated'), 0);
  assert.equal(socket.io.listenerCount('reconnect_failed'), 0);
  assert.deepEqual(socket.sent, []);
});

test('leaving the game route releases the socket, but an immediate remount keeps it', async () => {
  const { socket, state } = setup();
  await state().connect();
  await state().createRoom();
  socket.emit('game_started', game);
  const firstCleanup = state().enterRoomPage(room.code);
  firstCleanup();
  const cleanup = state().enterRoomPage(room.code);
  await Promise.resolve();
  assert.equal(socket.connected, true);
  assert.equal(state().isMyTurn(), true);
  cleanup();
  await Promise.resolve();
  assert.equal(socket.connected, false);
  assert.equal(state().roomCode, null);
  assert.equal(socket.sent.some(([event]) => event === 'leave_room'), false);
});

test('a rematch while disconnected at results restores the waiting room without a game snapshot', async () => {
  const { socket, state } = setup();
  await state().connect();
  await state().createRoom();
  socket.emit('game_started', game);
  socket.emit('game_state_updated', { ...game, phase: 'gameEnd', finishOrder: ['me', 'other'] });
  socket.disconnect();
  socket.emit('disconnect');
  socket.connect();
  socket.emit('room_updated', room);
  assert.equal(state().gameState, null);
  assert.equal(state().isConnected, true);
  assert.equal(state().roomCode, room.code);
  assert.equal(state().error, null);
  socket.emit('game_started', game);
  assert.equal(state().isMyTurn(), true);
});

test('authentication rejection clears the cached session before retry', async t => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const removed: string[] = [];
  t.after(() => {
    for (const [key, descriptor] of [['window', originalWindow], ['localStorage', originalStorage]] as const) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  });
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {} });
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, value: { removeItem: (key: string) => removed.push(key) },
  });
  const { socket, state } = setup();
  socket.connect = () => { socket.emit('connect_error', new Error('Invalid or expired token')); };
  assert.equal(await state().connect(), false);
  assert.deepEqual(removed, ['tienlen_session']);
  socket.connect = TestSocket.prototype.connect;
  assert.equal(await state().connect(), true);
});

test('connection failure resolves the wait and a retry can join', async () => {
  const { socket, state } = setup();
  socket.connect = () => { socket.emit('connect_error', new Error('Connection refused')); };
  assert.equal(await state().connect(), false);
  assert.equal(await state().joinRoom(room.code), false);
  assert.match(state().error!, /refused/);
  assert.equal(socket.listenerCount('connect'), 0);
  socket.connect = TestSocket.prototype.connect;
  assert.equal(await state().connect(), true);
  assert.equal(await state().joinRoom(room.code), true);
  assert.equal(socket.sent.length, 1);
});

test('a late join acknowledgement cannot restore a kicked player', async () => {
  const { socket, state } = setup();
  await state().connect();
  const joining = state().joinRoom(room.code);
  socket.emit('player_kicked', { playerId: session.userId });
  assert.equal(await joining, false);
  assert.equal(state().roomCode, null);
  assert.match(state().error!, /kicked/);
});

test('an acknowledgement timeout surfaces an error and allows a retry', async () => {
  const { socket, state } = setup();
  await state().connect();
  socket.emitWithAck = async () => { throw new Error('operation has timed out'); };
  assert.equal(await state().createRoom(), null);
  assert.match(state().error!, /did not respond/);
  socket.emitWithAck = TestSocket.prototype.emitWithAck;
  assert.equal(await state().createRoom(), room.code);
  assert.equal(state().error, null);
});

test('cancelling a pending login prevents it from opening a socket', async () => {
  let opened = 0;
  const store = createMultiplayerStore(async () => session, () => {
    opened++;
    return new TestSocket() as unknown as Socket;
  });
  const login = store.getState().connect();
  store.getState().disconnect();
  assert.equal(await login, false);
  assert.equal(opened, 0);
  assert.equal(store.getState().socket, null);
});

test('a waiting room reconnect joins once and closure prevents further rejoin', async () => {
  const { socket, state } = setup();
  await state().connect();
  await state().createRoom();
  socket.disconnect();
  socket.emit('disconnect');
  socket.connect();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(state().roomCode, room.code);
  assert.deepEqual(socket.sent.map(([event]) => event), ['create_room', 'join_room']);
  socket.emit('room_closed');
  socket.emit('connect');
  assert.equal(state().roomState, null);
  assert.equal(socket.sent.length, 2);
});

test('closing the old room during a switch does not cancel the new join', async () => {
  const { socket, state } = setup();
  await state().connect();
  await state().createRoom();
  const nextRoom = { ...room, code: 'XYZ456' };
  socket.emitWithAck = async () => {
    socket.emit('room_closed');
    return { success: true, room: nextRoom };
  };
  assert.equal(await state().joinRoom(nextRoom.code), true);
  assert.equal(state().roomCode, nextRoom.code);
  assert.equal(state().isConnected, true);
  assert.equal(state().error, null);
});
