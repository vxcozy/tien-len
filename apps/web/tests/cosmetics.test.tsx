import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup as render } from 'react-dom/server';
import { CardBack } from '../src/components/collection/card-back';
import { Avatar } from '../src/components/game/avatar';
import { catalog, type BackId, type PortraitId } from '../src/lib/collection';

test('every back has distinct artwork even without color or metadata', () => {
  assert.equal(catalog.back.length, 8);
  const shapes = new Set<string>();
  for (const { id } of catalog.back) {
    const svg = render(<CardBack back={id} />);
    assert.match(svg, /^<svg /);
    assert.match(svg, /viewBox="0 0 32 44"/);
    assert.match(svg, /^<svg [^>]*width="100%"/);
    assert.match(svg, /style="display:block;height:auto"/);
    assert.doesNotMatch(svg, /height="auto"/);
    assert.match(svg, /aria-hidden="true" focusable="false"/);
    assert.doesNotMatch(svg, /\s(?:id|href|tabindex)=|url\(|<image/i);
    const paths = svg.match(/ d="[^"]+"/g);
    assert.ok(paths && paths.length > 1, id);
    shapes.add(paths.join(''));
  }
  assert.equal(shapes.size, 8);
});

test('two Moonlit backs frame a heart with mirrored crescents alongside the original Moonlight', () => {
  const hand = render(<><CardBack back="moonlit" /><CardBack back="moon" /><CardBack back="moonlit" /></>);
  assert.doesNotMatch(hand, /\s(?:id|(?:xlink:)?href)=|url\(|<image/i);
  const cards = hand.match(/<svg\b[^]*?<\/svg>/g) ?? [];
  assert.equal(cards.length, 3);
  const [gift, original, repeat] = cards;
  assert.equal(gift, repeat);
  assert.match(gift, /data-back="moonlit"/);
  assert.equal(gift.match(/d="M16 17C12 8 2 15/g)?.length, 2);
  assert.match(gift, /transform="translate\(32 0\) scale\(-1 1\)"/);
  assert.match(gift, /d="M16 20C13 16 10 21 16 25/);
  assert.match(original, /d="M15 12A10 10/);
  assert.doesNotMatch(gift, /d="M15 12A10 10/);
});

test('reward backs keep their own gold-framed artwork when dealt together twice', () => {
  const rewards = [
    ['lotus', 'M16 29Q7 22 16 12'], // upright petal
    ['koi', 'M22 9C17 7 9 13 10 20'], // curved body
    ['dragon', 'M16 15C28 16 26 26 15 27'], // coiled tail
  ] as const;
  const hand = render(<>{[...rewards, ...rewards].map(([id], i) => <CardBack key={i} back={id} />)}</>);
  assert.doesNotMatch(hand, /\s(?:id|(?:xlink:)?href)=|url\(|<image/i);
  const cards = hand.match(/<svg\b[^]*?<\/svg>/g) ?? [];
  assert.equal(cards.length, 6);
  for (const [i, [id, motif]] of rewards.entries()) {
    assert.ok(cards[i].includes(`data-back="${id}"`), id);
    assert.ok(cards[i].includes(`d="${motif}`), id);
    assert.match(cards[i], /<path [^>]*stroke="oklch\(86% 0\.14 85\)" stroke-width="\.85" fill="none"/, id);
    assert.equal(cards[i + rewards.length], cards[i], id);
  }
});

test('portrait overrides draw the original animals, preserving size and mood', () => {
  const names = {
    pig: 'You', cat: 'Minh', panda: 'Linh', fox: 'Duc',
    rabbit: 'Hoa', seal: 'Tuan', otter: 'Mai', puppy: 'Nam',
  };
  for (const { id } of catalog.portrait) {
    if (id === 'flower-pig') continue;
    const name = id === 'pig' ? 'Minh' : 'You';
    const selected = render(<Avatar name={name} portrait={id} size="sm" mood="leading" />);
    const original = render(<Avatar name={names[id]} size="sm" mood="leading" />);
    assert.equal(selected.replace(/ data-portrait="[^"]+"/, ''), original, id);
    assert.notEqual(selected, render(<Avatar name={name} size="sm" mood="leading" />));
  }
});

test('the prize replaces the sailor hat on the expressive pig only for its wearer', () => {
  const pair = render(<><Avatar name="Minh" portrait="flower-pig" mood="happy" /><Avatar name="You" /></>);
  const [winner, opponent] = pair.split('</svg>');
  const ordinary = render(<Avatar name="You" mood="happy" />);
  assert.match(winner, /data-animal="pig" data-mood="happy" data-portrait="flower-pig"/);
  assert.match(winner, /class="harbor-avatar-head"/);
  assert.match(winner, /cx="32" cy="41" rx="10" ry="7"/);
  assert.match(ordinary, /rotate\(-12 32 16\)/);
  assert.doesNotMatch(winner, /rotate\(-12 32 16\)/);
  assert.ok((winner.match(/<circle /g)?.length ?? 0) > (ordinary.match(/<circle /g)?.length ?? 0));
  assert.equal(opponent + '</svg>', render(<Avatar name="You" />));
});

test('opponent names retain the original normalized crew and hash assignments', () => {
  for (const [name, animal] of [['  mINH ', 'cat'], ['Đan', 'panda'], [' Sam ', 'rabbit']]) {
    const svg = render(<Avatar name={name} />);
    assert.equal(svg.match(/data-animal="(\w+)"/)?.[1], animal);
    assert.doesNotMatch(svg, /data-portrait/);
  }
});

test('unknown and inherited keys fall back to the normal portrait and ruby back', () => {
  for (const id of ['retired', 'constructor', '__proto__', 'toString']) {
    assert.equal(render(<Avatar name="Mai" portrait={id as PortraitId} />), render(<Avatar name="Mai" />));
    assert.equal(render(<CardBack back={id as BackId} />), render(<CardBack back="ruby" />));
  }
});
