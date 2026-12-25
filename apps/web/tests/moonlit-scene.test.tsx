import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { MoonlitScene } from '../src/components/gift/moonlit-scene';

test('the keepsake is one named, described, responsive image without controls or visible text', () => {
  const html = renderToStaticMarkup(<MoonlitScene />);
  const svg = html.match(/^<svg\b[^>]*>/)?.[0];
  assert.ok(svg);
  assert.match(svg, /viewBox="0 0 400 290"/);
  assert.match(svg, /width="100%"/);
  assert.match(svg, /role="img"/);
  assert.match(svg, /focusable="false"/);
  const title = svg.match(/aria-labelledby="([^"]+)"/)?.[1];
  const description = svg.match(/aria-describedby="([^"]+)"/)?.[1];
  assert.ok(title && description);
  assert.ok(html.includes(`<title id="${title}">Two little pigs under a full moon</title>`));
  assert.ok(html.includes(`<desc id="${description}">Two pink pigs`));
  assert.doesNotMatch(html, /<(?:svg[^>]*>.*<svg|text|button|a|image|foreignObject|script)\b|\stabindex=/i);
});

test('two different pigs share a lantern boat with a heart over the water', () => {
  const html = renderToStaticMarkup(<MoonlitScene />);
  const [setting, boat] = html.split('data-motif="lantern-boat"');
  assert.match(setting, /<circle data-motif="full-moon"[^>]+r="77"/);
  assert.match(setting, /data-motif="harbor".*data-motif="river".*data-motif="reflections"/);
  assert.equal(boat.match(/data-motif="lantern"/g)?.length, 2);
  const pigs = boat.split('data-motif="pig"').slice(1);
  assert.equal(pigs.length, 2);
  assert.match(pigs[0], /data-motif="flower-crown".*?<path /);
  assert.match(pigs[1], /data-motif="straw-hat".*?<path /);
  for (const pig of pigs) {
    assert.equal(pig.match(/class="moonlit-eye"/g)?.length, 2);
    assert.equal(pig.match(/class="moonlit-lid"/g)?.length, 2);
  }
  assert.match(boat, /data-motif="heart"[^>]*><path /);
});

test('each copy resolves all its own gradients and accessible labels without sharing IDs', () => {
  const html = renderToStaticMarkup(<><MoonlitScene /><MoonlitScene /></>);
  const copies = html.match(/<svg\b.*?<\/svg>/g) ?? [];
  assert.equal(copies.length, 2);
  const seen = new Set<string>();
  for (const svg of copies) {
    const ids = Array.from(svg.matchAll(/\sid="([^"]+)"/g), m => m[1]);
    const refs = Array.from(svg.matchAll(/(?:url\(#|aria-(?:labelledby|describedby)=")([^")]+)/g), m => m[1]);
    assert.ok(refs.length > 2);
    assert.deepEqual(new Set(refs), new Set(ids));
    for (const id of ids) {
      assert.ok(!seen.has(id), `Duplicate SVG ID ${id}`);
      seen.add(id);
    }
  }
});
