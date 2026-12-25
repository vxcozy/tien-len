import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { CollectionScreen, selectionFor } from '../src/components/collection/collection-screen';
import { catalog, newCollection, type Profile } from '../src/lib/collection';

const initial: Profile = newCollection('2026-12-25');

function render(overrides: Partial<Profile> = {}, saved = true) {
  return renderToStaticMarkup(
    <CollectionScreen profile={{ ...initial, ...overrides }} saved={saved}
      onBack={() => assert.fail('unexpected navigation')} onEquip={() => assert.fail('unexpected equip')} />
  );
}

test('the initial collection shows every theme goal and lets players inspect locked themes', () => {
  const html = render();
  for (const item of catalog.theme) {
    assert.ok(html.includes('data-theme="' + item.id + '"'));
    assert.ok(html.includes('>' + item.name + '</b>'));
    assert.ok(html.includes('>' + item.goal + '</span>'));
  }
  assert.match(html, /aria-pressed="true" aria-label="Lantern Harbor, Equipped, Available"/);
  assert.match(html, /aria-pressed="false" aria-label="Midnight Market, Locked, Reach 100 XP"/);
  assert.equal(html.match(/<button[^>]* disabled/g)?.length, 1);
  assert.match(html, /disabled="">✓ Equipped<\/button>/);
  assert.match(html, /Progress saved in this browser only/);
  assert.match(html, /0\/2/);
});

test('Collection explains each active challenge and shows progress separately from lifetime lanterns', () => {
  const html = render({ date: '2026-12-9', games: 3, dailyGames: 1, lanterns: 4,
    progress: { cards: 5, pairs: 1, wins: 0, black: 4 } });
  const details = html.match(/<details class="collection-goals">.*?<\/details>/)?.[0];
  assert.ok(details);
  assert.match(details, /<summary>.*4 lanterns.*Daily challenges<\/summary>/);
  assert.match(details, /Play 8 cards<\/span><b>5\/8/);
  assert.match(details, /Play a pair<\/span><b>✓ 1\/1/);
  assert.match(details, /Win a game<\/span><b>0\/1/);
  assert.doesNotMatch(details, /black cards/);
  assert.match(details, /1 lantern per completed goal.*local midnight/);
  assert.match(render({ date: '' }), /Loading today’s challenges/);
});

test('mixed equipment and level progress come from the current profile on first render', () => {
  const html = render({
    xp: 140, games: 5, wins: 2, dailyGames: 4,
    equipped: { theme: 'market', back: 'jade', portrait: 'fox' },
  }, false);
  assert.match(html, /Level 2</);
  assert.match(html, /5 games · 2 wins/);
  assert.match(html, /140 XP/);
  assert.match(html, /<progress[^>]*value="40" max="100"/);
  assert.match(html, /60 XP to next level/);
  assert.match(html, /2\/2<\/b><strong>✓ \+20 XP/);
  assert.match(html, /Session only/);
  assert.doesNotMatch(html, /Progress saved/);
  assert.equal(html.match(/data-theme="([^"]+)"/)?.[1], 'market');
  assert.match(html, /data-portrait="fox"/);
  assert.equal(html.match(/data-back="jade"/g)?.length, 3);
});

test('a new level resets the meter and an unfinished daily goal has no check mark', () => {
  const html = render({ xp: 100, games: 3, wins: 1, dailyGames: 1 });
  assert.match(html, /Level 2</);
  assert.match(html, /100 XP to next level/);
  assert.match(html, /1\/2<\/b><strong>\+20 XP/);
});

test('locked previews can change the illustration but never produce an equip choice', () => {
  for (const [category, id] of [
    ['theme', 'market'], ['back', 'moon'], ['portrait', 'flower-pig'],
  ] as const) {
    const state = selectionFor(initial, category, id);
    assert.equal(state.unlocked, false);
    assert.equal(state.equipped, false);
    assert.equal(state.preview[category], id);
    assert.equal(state.choice, null);
  }
  assert.equal(selectionFor(initial, 'theme', 'harbor').choice, null);
  const wrongCategory = selectionFor(initial, 'theme', 'jade');
  assert.equal(wrongCategory.choice, null);
  assert.deepEqual(wrongCategory.preview, initial.equipped);
  assert.deepEqual(initial.equipped, { theme: 'harbor', back: 'ruby', portrait: 'pig' });
});

test('the card back link opens the right category with only earned prizes available', () => {
  const profile = { ...initial, games: 3, lanterns: 4 };
  const html = renderToStaticMarkup(<CollectionScreen profile={profile} initialCategory="back"
    saved onBack={() => {}} onEquip={() => {}} />);
  assert.match(html, /data-category="back"/);
  assert.match(html, /4 lanterns/);
  assert.match(html, /River Koi, Unlocked, Earn 4 lanterns/);
  assert.match(html, /Golden Dragon, Locked, Earn 9 lanterns/);
  assert.deepEqual(selectionFor(profile, 'back', 'koi').choice, { category: 'back', id: 'koi' });
  assert.equal(selectionFor(profile, 'back', 'dragon').choice, null);
});

test('successive choices preserve equipped categories and discard an intervening locked preview', () => {
  const profile = { ...initial, games: 2, wins: 1, xp: 80, dailyGames: 2 };
  const theme = selectionFor(profile, 'theme', 'bamboo');
  assert.deepEqual(theme.choice, { category: 'theme', id: 'bamboo' });
  const garden = { ...profile, equipped: theme.preview };
  assert.equal(selectionFor(garden, 'portrait', 'puppy').choice, null);
  const back = selectionFor(garden, 'back', 'moon');
  assert.deepEqual(back.choice, { category: 'back', id: 'moon' });
  assert.deepEqual(back.preview, { theme: 'bamboo', back: 'moon', portrait: 'pig' });
  const final = selectionFor({ ...garden, equipped: back.preview }, 'portrait', 'fox');
  assert.deepEqual(final.choice, { category: 'portrait', id: 'fox' });
  assert.deepEqual(final.preview, { theme: 'bamboo', back: 'moon', portrait: 'fox' });
  assert.deepEqual(theme.preview, { theme: 'bamboo', back: 'ruby', portrait: 'pig' });
});
