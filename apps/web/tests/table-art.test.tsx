import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { TableArt } from '../src/components/collection/table-art';
import { catalog, type ThemeId } from '../src/lib/collection';

function renderArt(theme: ThemeId) {
  return renderToStaticMarkup(<TableArt theme={theme} />);
}

test('each collection theme renders its own landscape and foreground geometry', () => {
  const motifs: Record<ThemeId, string> = {
    harbor: 'junk-hull',
    blossom: 'cherry-petal',
    bamboo: 'bamboo-spray',
    market: 'market-lights',
    moonlit: 'moonlit-lanterns',
  };
  const horizons = new Set<string>();
  const foregrounds = new Set<string>();
  for (const { id } of catalog.theme) {
    const html = renderArt(id);
    for (const [theme, motif] of Object.entries(motifs)) {
      assert.equal(html.includes(motif), theme === id, `${id} should only include its own motif`);
    }
    // Compare path data alone so changing a label or fill cannot pass as new scenery.
    const [horizon, ...corners] = html.split('</svg>');
    const paths = (svg: string) => Array.from(svg.matchAll(/<path\b[^>]*\sd="([^"]+)"/g), m => m[1]);
    const landscape = paths(horizon);
    const details = paths(corners.join(''));
    assert.ok(landscape.length && details.length, id);
    horizons.add(landscape.join(' '));
    foregrounds.add(details.join(' '));
  }
  assert.equal(horizons.size, catalog.theme.length);
  assert.equal(foregrounds.size, catalog.theme.length);
});

test('Moonlit Harbor pairs a full moon and twin lanterns with a lit waterfront', () => {
  const html = renderArt('moonlit');
  assert.match(html, /<circle cx="120" cy="95" r="52"/);
  assert.match(html, /d="M654 219V178/); // upturned pavilion eaves
  assert.equal(html.match(/d="M-9-24C-34-17/g)?.length, 2);
  assert.equal(html.match(/class="moonlit-stars"/g)?.length, 2);
  assert.match(html, /class="moonlit-ripples"/);
  assert.doesNotMatch(html, /\sid=|url\(|(?:xlink:)?href=/i);
});

test('invalid and inherited theme names render the starter harbor', () => {
  for (const theme of ['retired', 'constructor', '__proto__', 'toString']) {
    assert.equal(renderArt(theme as ThemeId), renderArt('harbor'));
  }
});

test('scenery is a single hidden decoration with no controls, focus stops or external assets', () => {
  for (const { id } of catalog.theme) {
    const html = renderArt(id);
    assert.match(html, /^<span class="table-art" aria-hidden="true">.*<\/span>$/);
    assert.equal(html.match(/<span\b/g)?.length, 1);
    assert.doesNotMatch(html, /<(button|a|input|select|textarea|image|img|foreignObject|script)\b/i);
    assert.doesNotMatch(html, /\s(tabindex|role|href|src|aria-live|data-play-card)=/i);
    const svgs = html.match(/<svg\b[^>]*>/g) ?? [];
    assert.ok(svgs.length > 0);
    for (const svg of svgs) assert.match(svg, /focusable="false"/);
  }
});

test('the active table and its collection swatch can coexist without SVG ID collisions', () => {
  for (const { id } of catalog.theme) {
    const html = renderToStaticMarkup(
      <>
        <main className="match" data-theme={id}><TableArt theme={id} /></main>
        <span className="theme-sample" data-theme={id}><TableArt theme={id} /></span>
      </>
    );
    assert.equal(html.split(renderArt(id)).length - 1, 2);
    const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), m => m[1]);
    assert.equal(new Set(ids).size, ids.length);
  }
});
