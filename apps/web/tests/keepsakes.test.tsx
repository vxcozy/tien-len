import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup as render } from 'react-dom/server';
import { TienLenGame } from '@tienlen/engine';
import { DEFAULT_GAME_SETTINGS } from '@tienlen/shared';
import { KeepsakeAlbum } from '../src/components/collection/keepsake-album';
import { KeepsakeCard } from '../src/components/collection/keepsake-card';
import { KeepNight } from '../src/components/collection/keepsake-dialog';
import { albumLimit, captionLimit, keepsakeFor, readAlbum, recap } from '../src/lib/keepsakes';
import { createCollectionStore } from '../src/stores/collection-store';

const a = 'first-private-id';
const b = 'second-private-id';

function deal(instant = false) {
  const game = new TienLenGame([a, b], new Map([[a, 'Bảo'], [b, 'Mai']]), {
    ...DEFAULT_GAME_SETTINGS, tableForTwo: true, maxPlayers: 2,
    instantWins: { ...DEFAULT_GAME_SETTINGS.instantWins, dragon: instant },
  });
  // Ordered deck gives the first player a dragon, or thirteen singles.
  game.start(() => .99999);
  if (!instant) {
    for (const card of game.getStateForPlayer(a).myHand) {
      game.playCards(a, [card.id]);
      if (game.getPhase() === 'playing') game.pass(b);
    }
  }
  return game;
}

test('both partners get the same keepsake with only the final public play', () => {
  const game = deal();
  const state = game.getStateForPlayer(b);
  assert.equal(state.myHand.length, 13);
  const card = keepsakeFor(state);
  assert.deepEqual(card, {
    matchId: game.matchId, winner: 'Bảo', partner: 'Mai', playedAt: state.finishedAt,
    cards: ['2s'], pairedHearts: 0, caption: '', hands: [true],
  });
  assert.deepEqual(card, keepsakeFor(game.getStateForPlayer(a)));
  assert.match(render(<KeepNight state={state} kept={false} />), /Make a keepsake/);
  assert.match(render(<KeepNight state={state} kept />), /View keepsake/);
  assert.equal(keepsakeFor({ ...state, phase: 'playing' }), null);
  assert.equal(keepsakeFor({ ...state, settings: DEFAULT_GAME_SETTINGS }), null);
  state.players[0].handSize = 3;
  assert.equal(keepsakeFor(state), null);
});

test('only a completed Date Night yields a postcard, including its comeback and paired hearts', () => {
  const state = deal().getStateForPlayer(a);
  state.settings = { ...state.settings, bestOf: 3 };
  assert.equal(keepsakeFor(state), null);
  state.dateNight = { bestOf: 3, winners: [a], interrupted: false };
  assert.equal(render(<KeepNight state={state} kept={false} />), '');
  state.dateNight = { ...state.dateNight, champion: a, winners: [b, a, a] };
  state.pairedHearts = 4;
  const card = keepsakeFor(state)!;
  assert.deepEqual(recap(card), { format: 'Best of 3', score: '2–1', title: 'The comeback' });
  const html = render(<KeepsakeCard card={{ ...card, caption: 'Thắng <3 & 🎇' }} />);
  assert.match(html, /Bảo won 2–1 against Mai\. Winning play 2♠\. 4 heart exchanges\. Thắng &lt;3 &amp; 🎇/);
  assert.ok(!html.includes(a) && !html.includes(b));
  state.dateNight.interrupted = true;
  assert.equal(keepsakeFor(state), null);
  assert.deepEqual(recap({ ...card, hands: [true, false, true, false, true] }),
    { format: 'Best of 5', score: '3–2', title: 'Down to the wire' });
});

test('an instant win keeps the original date without publishing the winning hand', t => {
  const midnight = new Date(2026, 11, 28).getTime();
  t.mock.timers.enable({ apis: ['Date'], now: midnight - 1 });
  const game = deal(true);
  t.mock.timers.tick(2000);
  const card = keepsakeFor(game.getStateForPlayer(b))!;
  assert.equal(card.playedAt, midnight - 1);
  assert.deepEqual(card.cards, []);
  assert.match(render(<KeepsakeCard card={card} />), /Instant win/);
});

test('album loading drops invalid records, extra fields and duplicate results', () => {
  const card = keepsakeFor(deal().getStateForPlayer(a))!;
  assert.deepEqual(readAlbum(undefined), []);
  assert.deepEqual(readAlbum([
    null, { ...card, playedAt: -1 }, { ...card, cards: ['2x'] }, { ...card, hands: [false, true] },
    { ...card, caption: 'x'.repeat(captionLimit + 1) }, { ...card, pairedHearts: -1 },
    { ...card, myHand: ['3s'] }, { ...card, caption: 'duplicate' },
  ]), [card]);
  const records = Array.from({ length: albumLimit + 1 }, (_, i) => ({ ...card, matchId: String(i) }));
  assert.deepEqual(readAlbum(records), records.slice(0, albumLimit));
});

test('saving and removing keepsakes across tabs preserves rewards and other postcards past midnight', async () => {
  let raw: string | null = null;
  let day = '2026-12-27';
  const tab = () => createCollectionStore(() => ({
    getItem: () => raw, setItem: (_, value) => { raw = value; },
  }), () => day, async (_, write) => write());
  const first = tab();
  const second = tab();
  const state = deal().getStateForPlayer(a);
  await first.finish(state);
  const { xp, reward } = first.store.getState().profile;
  assert.ok(xp > 0);
  const card = { ...keepsakeFor(state)!, caption: '♥' };
  const next = { ...card, matchId: 'later' };
  await first.keep(card);
  await second.keep({ ...card, caption: 'duplicate' });
  await second.keep(next);
  first.refresh();
  assert.deepEqual(first.store.getState().profile.keepsakes, [next, card]);
  assert.deepEqual(first.store.getState().profile.reward, reward);
  day = '2026-12-28';
  await first.removeKeepsake(card.matchId);
  second.refresh();
  const { profile } = second.store.getState();
  assert.equal(profile.xp, xp);
  assert.deepEqual(profile.keepsakes, [next]);
  assert.match(render(<KeepsakeAlbum loaded saved cards={profile.keepsakes} />), /A hand for two/);
});

test('a full album keeps its oldest postcard and unavailable storage offers a tab-only album', async () => {
  const card = keepsakeFor(deal().getStateForPlayer(a))!;
  const session = createCollectionStore(() => { throw new Error('denied'); });
  for (let i = 0; i <= albumLimit; i++) await session.keep({ ...card, matchId: String(i) });
  const { profile, saved } = session.store.getState();
  assert.equal(profile.keepsakes.length, albumLimit);
  assert.equal(profile.keepsakes.at(-1)?.matchId, '0');
  assert.equal(saved, false);
  assert.match(render(<KeepsakeAlbum loaded saved={saved} cards={[]} />), /This tab only/);
});
