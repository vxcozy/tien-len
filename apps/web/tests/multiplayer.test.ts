import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { io, type Socket } from 'socket.io-client';
import type { ClientGameState, RoomState, TableHeart } from '@tienlen/shared';
import { createServer } from 'node:http';
import next from 'next';
import { createMultiplayerStore } from '../src/stores/multiplayer-store';
import { creditMatch, newCollection } from '../src/lib/collection';

async function startWebApp() {
  const app = next({ dev: false });
  await app.prepare();
  const server = createServer(app.getRequestHandler());
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  return {
    origin: 'http://127.0.0.1:' + address.port,
    async close() {
      server.close();
      await app.close();
    },
  };
}

async function checkHomeScreen(origin: string, markup: string) {
  const buttons = [...markup.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)]
    .filter(([, attrs]) => !/\bdisabled\b/.test(attrs))
    .map(([, , body]) => body.replace(/<[^>]+>/g, '').trim());
  assert.ok(buttons.includes('Solo'));
  assert.ok(buttons.includes('Multiplayer'));
  assert.match(markup, /<button[^>]*aria-label="Solo difficulty" aria-haspopup="dialog"/);
  assert.match(markup, /<button[^>]*value="classic" aria-pressed="true"/);
  assert.match(markup, /href="\/collection"/);
  assert.match(markup, /aria-label="Daily challenges"/);
  assert.match(markup, /aria-label="Open your gift" aria-haspopup="dialog"/);
  assert.doesNotMatch(markup, /data-motif="lantern-boat"/);
  assert.match(markup, /<dialog[^>]*aria-label="How to play"/);
  // The visible title is part of the illustration. Check that the PNG
  // actually loads, since the heading alone is for screen readers.
  assert.ok(!markup.includes('data:image/png;base64,'), 'The home page should load the PNG separately');
  const dealer = markup.match(/<img\b[^>]*class="dealer"[^>]*>/)?.[0];
  const variants = dealer?.match(/srcSet="([^"]+)"/i)?.[1].replaceAll('&amp;', '&').split(', ');
  assert.ok(variants && variants.length > 1, 'Expected responsive artwork on the home page');
  const mobile = new URL(variants[0].split(' ')[0], origin);
  assert.equal(mobile.origin, origin);
  assert.equal(mobile.searchParams.get('url'), '/dealer-harbor.png');
  const artwork = await fetch(new URL('/dealer-harbor.png', origin));
  assert.equal(artwork.status, 200);
  assert.equal(artwork.headers.get('content-type'), 'image/png');
  const png = Buffer.from(await artwork.arrayBuffer());
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(png.subarray(-8).toString('hex'), '49454e44ae426082');
  const optimized = await fetch(mobile, { headers: { Accept: 'image/webp' } });
  assert.equal(optimized.status, 200);
  assert.equal(optimized.headers.get('content-type'), 'image/webp');
  const webp = Buffer.from(await optimized.arrayBuffer());
  assert.equal(webp.toString('ascii', 8, 12), 'WEBP');
  assert.ok(webp.length < png.length);
  return `Home HTML ${Buffer.byteLength(markup)} bytes, mobile art ${webp.length} bytes, original PNG ${png.length} bytes`;
}

function nextEvent<T>(socket: Socket, event: string): Promise<T> {
  return new Promise(resolve => socket.once(event, resolve));
}

test('private hands, full match, reconnection and rematch on the built server', { timeout: 30000 }, async t => {
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  const web = await startWebApp();
  t.after(() => web.close());
  const session = (name: string) => fetch(web.origin + '/api/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, userId: 'client-chosen-id' }),
  });
  for (const [path, label] of [['/', 'How to play'], ['/collection', 'Lantern Harbor'],
    ['/collection?category=back', 'Golden Dragon'], ['/lobby', 'Join Room'], ['/game/solo', 'Dealing cards'],
    ['/together', 'Create a table'], ['/together/ABC234', 'Join the table'],
    ['/together/bad', 'invitation is incomplete']]) {
    const response = await fetch(web.origin + path);
    assert.equal(response.status, 200, path);
    const markup = await response.text();
    assert.ok(markup.includes(label), path);
    if (path === '/together') {
      assert.match(markup, /Date Night/);
      assert.match(markup, /<input(?=[^>]*name="format")(?=[^>]*checked)(?=[^>]*value="3")[^>]*>/);
      assert.match(markup, /Best of 5/);
      assert.match(markup, /Single/);
    }
    if (path === '/together/ABC234') assert.doesNotMatch(markup, /name="format"/);
    if (path === '/') t.diagnostic(await checkHomeScreen(web.origin, markup));
  }

  const server = spawn(process.execPath, ['../server/dist/index.js'], {
    env: { ...process.env, NODE_ENV: 'production', PLAYER_DB: ':memory:', PORT: '0' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(() => { server.kill(); });
  const lines = createInterface({ input: server.stdout });
  const [line] = await once(lines, 'line');
  const port = /running on port (\d+)/.exec(line)?.[1];
  assert.ok(port && port !== '0', line);
  const url = 'http://127.0.0.1:' + port;
  const connect = (token: string, autoConnect = true) => {
    const socket = io(url, { auth: { token }, reconnection: false, autoConnect });
    t.after(() => { socket.disconnect(); });
    return socket;
  };

  assert.equal((await session('  ')).status, 400);
  const initial = await session('Mai');
  const cookie = initial.headers.get('set-cookie')!;
  assert.match(cookie, /HttpOnly/i);
  const renewed = await fetch(web.origin + '/api/session', {
    method: 'POST', headers: { 'Content-Type': 'application/json', cookie: cookie.split(';')[0] },
    body: JSON.stringify({ name: 'Linh' }),
  });
  assert.equal((await renewed.json()).userId, (await initial.json()).userId);
  const invalid = connect('invalid');
  await nextEvent(invalid, 'connect_error');
  const players = await Promise.all(['Host', 'Guest'].map(async name => {
    const response = await session(name);
    assert.equal(response.status, 200);
    const sessionData = await response.json();
    const { token, userId } = sessionData;
    assert.notEqual(userId, 'client-chosen-id');
    if (name === 'Host') {
      const store = createMultiplayerStore(async () => sessionData, key => connect(key, false));
      assert.equal(await store.getState().connect(), true);
      return { socket: store.getState().socket!, userId, token, store };
    }
    const socket = connect(token);
    await nextEvent(socket, 'connect');
    return { socket, userId, token };
  }));
  const [host, guest] = players;
  const hostState = host.store!.getState;
  const invite = await hostState().enterTableForTwo(undefined, undefined, 3);
  assert.ok(invite);
  const guestInvite = await guest.socket.emitWithAck('join_room', { code: invite, tableForTwo: true });
  assert.equal(guestInvite.room.settings.tableForTwo, true);
  assert.equal(guestInvite.room.settings.maxPlayers, 2);
  assert.equal(guestInvite.room.settings.bestOf, 3);
  assert.equal(guestInvite.room.players.length, 2);
  const expand = await host.socket.emitWithAck('update_settings', { settings: { maxPlayers: 8 } });
  assert.match(expand.error, /two seats/);
  const thirdSession = await session('Third');
  const third = connect((await thirdSession.json()).token);
  await nextEvent(third, 'connect');
  const extra = await third.emitWithAck('join_room', { code: invite });
  assert.match(extra.error, /full/);

  // A second identity cannot take the reserved seat, even using its old name.
  const offline = nextEvent<{ playerId: string }>(guest.socket, 'player_disconnected');
  hostState().disconnect();
  assert.equal((await offline).playerId, host.userId);
  const impostor = await third.emitWithAck('join_room', { code: invite, tableForTwo: true, playerName: 'Host' });
  assert.match(impostor.error, /full/);
  assert.equal(await hostState().enterTableForTwo(invite, '  Mai  '), invite);
  host.socket = hostState().socket!;
  const seats = hostState().roomState!.players;
  assert.equal(seats.length, 2);
  assert.equal(hostState().roomState!.hostId, host.userId);
  assert.equal(seats.find(p => p.id === host.userId)?.name, 'Mai');
  const message = nextEvent<{ playerName: string }>(guest.socket, 'chat_message');
  assert.ok((await host.socket.emitWithAck('chat_message', { message: 'Ready?' })).success);
  assert.equal((await message).playerName, 'Mai');

  // Require a playable deal even when the shuffle would produce an instant win.
  const instantWins = Object.fromEntries(Object.keys(guestInvite.room.settings.instantWins).map(key => [key, false]));
  assert.ok((await host.socket.emitWithAck('update_settings', { settings: { instantWins } })).success);
  const moonDeal = players.map(p => nextEvent<ClientGameState>(p.socket, 'game_started'));
  assert.ok((await guest.socket.emitWithAck('toggle_ready', {})).success);
  assert.ok((await host.socket.emitWithAck('start_game', {})).success);
  let dateHands = await Promise.all(moonDeal);
  for (const snapshot of dateHands) {
    assert.equal(snapshot.settings.tableForTwo, true);
    assert.equal(snapshot.players.length, 2);
    assert.equal(snapshot.players.find(p => p.id === host.userId)?.name, 'Mai');
    assert.equal(snapshot.myHand.length, 13);
  }
  const matchId = hostState().gameState!.matchId;
  assert.ok(matchId);
  const hearts = () => Promise.all(players.map(p => nextEvent<TableHeart>(p.socket, 'table_heart')));
  assert.deepEqual(await third.emitWithAck('send_heart', { matchId }), { success: false });
  const sent = hearts();
  assert.ok((await host.socket.volatile.timeout(2500).emitWithAck('send_heart', {
    matchId, playerId: guest.userId, paired: true,
  })).success);
  for (const event of await sent) {
    assert.deepEqual(event, { matchId, playerId: host.userId, paired: false });
  }
  assert.deepEqual(await host.socket.emitWithAck('send_heart', { matchId }), { success: false });
  const reply = hearts();
  assert.ok((await guest.socket.emitWithAck('send_heart', { matchId })).success);
  for (const event of await reply) {
    assert.deepEqual(event, { matchId, playerId: guest.userId, paired: true });
  }
  const reactions = players.map(p => nextEvent(p.socket, 'table_reaction'));
  guest.socket.emit('send_reaction', { matchId, playerId: host.userId, kind: 'clap' });
  for (const reaction of await Promise.all(reactions)) {
    assert.deepEqual(reaction, { matchId, playerId: guest.userId, kind: 'clap' });
  }
  assert.equal(await hostState().enterTableForTwo(invite, 'Another name'), invite);
  assert.equal(hostState().roomState!.players.find(p => p.id === host.userId)?.name, 'Mai');
  const first = dateHands[0].currentPlayerIndex;
  for (let turn = 0; turn < 25; turn++) {
    await delay(110);
    const finished = turn === 24 && nextEvent<RoomState>(guest.socket, 'room_updated');
    const update = states('game_state_updated');
    const action = turn % 2 === 0
      ? await players[first].socket.emitWithAck('play_cards', { cardIds: [dateHands[first].myHand[0].id] })
      : await players[1 - first].socket.emitWithAck('pass', {});
    assert.equal(action.success, true, action.error);
    dateHands = await update;
    if (finished) assert.equal((await finished).isGameInProgress, false);
  }
  const winner = players[first].userId;
  assert.deepEqual(dateHands[0].dateNight?.winners, [winner]);
  assert.deepEqual(dateHands.map(hand => hand.pairedHearts), [1, 1]);
  assert.deepEqual(dateHands[1].dateNight, dateHands[0].dateNight);
  const offer = nextEvent<RoomState>(guest.socket, 'room_updated');
  hostState().requestRematch();
  assert.deepEqual((await offer).rematchOffer, { matchId, playerId: host.userId });
  const newHand = states('game_started');
  assert.ok((await guest.socket.emitWithAck('date_ready', { matchId, ready: true })).success);
  for (const hand of await newHand) {
    assert.notEqual(hand.matchId, matchId);
    assert.equal(hand.players[hand.currentPlayerIndex].id, winner);
    assert.equal(hand.myHand.length, 13);
    assert.deepEqual(hand.dateNight?.winners, [winner]);
  }
  assert.ok((await guest.socket.emitWithAck('leave_room', {})).success);
  const code = await hostState().createRoom();
  assert.ok(code);
  const wrongTable = await third.emitWithAck('join_room', { code, tableForTwo: true });
  assert.match(wrongTable.error, /invitation has expired/);
  third.disconnect();
  const joined = await guest.socket.emitWithAck('join_room', { code });
  assert.equal(joined.room.players.length, 2);
  // A legal instant win would skip the turn sequence exercised here.
  assert.ok((await host.socket.emitWithAck('update_settings', { settings: { instantWins } })).success);

  function states(event: string) {
    return Promise.all(players.map(p => nextEvent<ClientGameState>(p.socket, event)));
  }
  async function start() {
    assert.ok((await guest.socket.emitWithAck('toggle_ready', {})).success);
    const deal = states('game_started');
    assert.ok((await host.socket.emitWithAck('start_game', {})).success);
    return deal;
  }
  let hands = await start();
  assert.ok(hands[0].matchId);
  assert.equal(hands[0].matchId, hands[1].matchId);
  const firstMatch = hands[0].matchId;
  assert.deepEqual(await host.socket.emitWithAck('send_heart', { matchId: firstMatch }), { success: false });
  const kick = await host.socket.emitWithAck('kick_player', { playerId: guest.userId });
  assert.match(kick.error, /lobby/i);
  assert.ok(hands[0].turnDeadline && hands[0].turnDeadline > Date.now());
  assert.equal(hands[1].turnDeadline, hands[0].turnDeadline);
  assert.deepEqual(hands.map(h => h.myHand.length), [13, 13]);
  assert.equal(new Set(hands.flatMap(h => h.myHand.map(c => c.id))).size, 26);
  assert.deepEqual(hands.map(h => h.myPlayerId), players.map(p => p.userId));

  const disconnected = nextEvent(host.socket, 'player_disconnected');
  guest.socket.disconnect();
  await disconnected;
  guest.socket = connect(guest.token);
  const restored = await nextEvent<ClientGameState>(guest.socket, 'game_state_updated');
  assert.deepEqual(restored.myHand, hands[1].myHand);
  assert.equal(restored.matchId, firstMatch);
  const leader = hands[0].currentPlayerIndex;
  const follower = 1 - leader;
  const illegal = await players[follower].socket.emitWithAck('pass', {});
  assert.match(illegal.error, /turn/i);
  for (let i = 0; i < 25; i++) {
    // Stay below the game's five actions/sec per player.
    await delay(110);
    const seat = i % 2 === 0 ? leader : follower;
    assert.equal(hands[seat].currentPlayerIndex, seat);
    assert.equal(hostState().isMyTurn(), seat === 0);
    const update = states('game_state_updated');
    const result = seat === leader
      ? await players[seat].socket.emitWithAck('play_cards', { cardIds: [hands[seat].myHand[0].id] })
      : await players[seat].socket.emitWithAck('pass', {});
    assert.equal(result.success, true, result.error);
    hands = await update;
  }
  assert.deepEqual(hands.map(h => h.phase), ['gameEnd', 'gameEnd']);
  assert.equal(hands[0].finishOrder[0], players[leader].userId);
  for (const [seat, result] of hands.entries()) {
    assert.equal(result.matchId, firstMatch);
    assert.equal(result.turnHistory.length, 20);
    assert.equal(result.myPlayStats?.cards, seat === leader ? 13 : 0);
    const profile = creditMatch(newCollection('2026-12-9'), result);
    assert.equal(profile.lanterns, seat === leader ? 2 : 0);
    assert.equal(profile.games, 1);
    assert.equal(profile.xp, seat === leader ? 40 : 20);
    assert.equal(creditMatch(profile, result), profile);
  }
  assert.ok((await guest.socket.emitWithAck('request_rematch', {})).error);
  assert.equal(hostState().gameState?.phase, 'gameEnd');
  const reset = players.map(p => nextEvent<RoomState>(p.socket, 'rematch_started'));
  hostState().requestRematch();
  for (const room of await Promise.all(reset)) {
    assert.equal(room.isGameInProgress, false);
    assert.ok(room.players.every(p => !p.isReady));
  }
  assert.equal(hostState().gameState, null);
  const shortTurn = await host.socket.emitWithAck('update_settings', { settings: { turnTimeoutSeconds: 10 } });
  assert.equal(shortTurn.success, true);
  const [again] = await start();
  assert.ok(again.matchId);
  assert.notEqual(again.matchId, firstMatch);
  assert.equal(again.phase, 'playing');
  assert.equal(again.players[again.currentPlayerIndex].id, players[leader].userId);
  assert.equal(again.turnHistory.length, 0);

  // Navigating away releases the host socket, leaving time to reclaim the same seat.
  const cleanup = hostState().enterRoomPage(code);
  const away = nextEvent<{ playerId: string }>(guest.socket, 'player_disconnected');
  cleanup();
  assert.equal((await away).playerId, host.userId);
  assert.equal(hostState().socket, null);
  const returned = nextEvent<{ playerId: string }>(guest.socket, 'player_reconnected');
  assert.equal(await hostState().connect(), true);
  host.socket = hostState().socket!;
  assert.equal((await returned).playerId, host.userId);
  if (!hostState().gameState) {
    await nextEvent(hostState().socket!, 'game_state_updated');
  }
  assert.deepEqual(hostState().gameState?.myHand, again.myHand);
  assert.equal(hostState().gameState?.matchId, again.matchId);
  assert.equal(hostState().gameState?.turnDeadline, again.turnDeadline);
  assert.equal(again.settings.turnTimeoutSeconds, 10);
  const expired = await states('game_state_updated');
  for (const snapshot of expired) {
    assert.equal(snapshot.turnHistory.length, 1);
    assert.equal(snapshot.turnHistory[0].playerId, players[leader].userId);
    assert.equal(snapshot.turnHistory[0].action, 'play');
    // Rematches rotate the winner to seat zero. Socket order stays fixed.
    assert.equal(snapshot.currentPlayerIndex, 1);
    assert.equal(snapshot.players[snapshot.currentPlayerIndex].id, players[follower].userId);
    assert.ok(snapshot.turnDeadline! > again.turnDeadline!);
  }
  assert.equal(expired[leader].myHand.length, 12);
  assert.equal(expired[follower].myHand.length, 13);
});
