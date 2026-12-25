import assert from 'node:assert/strict';
import test from 'node:test';
import { createDeck, detectCombination } from '@tienlen/engine';
import { animatePlayEffects } from '../src/components/game/play-effects';
import { CARD_STEP, LANDING } from '../src/components/game/table-feedback';
import { particlePositions } from '../src/lib/scene-layout';

test('gold dust starts in bounds and each scene can animate its own buffer', () => {
  const layout = () => particlePositions(30, 3, 12, 8, 6, -2);
  const first = layout();
  const second = layout();
  assert.equal(first.length, 90);
  assert.deepEqual(first, second);
  for (let i = 0; i < first.length; i += 3) {
    assert.ok(Math.abs(first[i]) <= 6);
    assert.ok(Math.abs(first[i + 1]) <= 4);
    assert.ok(Math.abs(first[i + 2] + 2) <= 3);
  }
  first[1] += 1;
  assert.notEqual(first[1], second[1]);
  assert.deepEqual(second, layout());
});

function combination(ids: string) {
  const wanted = ids.split(' ');
  const cards = createDeck().filter(card => wanted.includes(card.id));
  assert.equal(cards.length, wanted.length);
  const play = detectCombination(cards);
  assert.ok(play);
  return play;
}

// Model only the DOM boundary and the two ways WAAPI's finished promise settles.
function table(hasCards = true) {
  const layers = new Set<Part>();
  const effects: { part: Part; frames: Keyframe[]; delay: number; duration: number }[] = [];
  class Part {
    className = '';
    style: Record<string, string> = {};
    attributes = new Map<string, string>();
    children: Part[] = [];
    setAttribute(name: string, value: string) { this.attributes.set(name, value); }
    append(child: Part) { this.children.push(child); }
    remove() { layers.delete(this); }
    animate(frames: Keyframe[], timing: { delay: number; duration: number }) {
      effects.push({ part: this, frames, ...timing });
      let finish!: () => void;
      let cancel!: () => void;
      const finished = new Promise<void>((resolve, reject) => {
        finish = resolve;
        cancel = () => reject(new DOMException('Cancelled', 'AbortError'));
      });
      return { finished, cancel, finish };
    }
  }
  const group = {
    offsetWidth: 128, offsetHeight: 126,
    parentElement: { append: (layer: Part) => layers.add(layer) },
  };
  const root = {
    ownerDocument: { createElement: () => new Part() },
    querySelector: (selector: string) => hasCards && selector === '.pile > .played-cards' ? group : null,
  } as unknown as HTMLElement;
  return { root, effects, layers };
}

test('ordinary plays, short runs and a missing pile leave no effect behind', () => {
  const { root, layers, effects } = table();
  for (const ids of ['As', '4s 4h', '5c 5s 5d', '3s 4c 5h', '3s 4c 5h 6d']) {
    assert.deepEqual(animatePlayEffects(root, combination(ids)), []);
  }
  assert.equal(layers.size, 0);
  assert.equal(effects.length, 0);
  assert.deepEqual(animatePlayEffects(table(false).root, combination('2h')), []);
});

test('each bomb launches one ring and outward sparks at the last landing, including four twos', async () => {
  for (const ids of ['2s 2c 2d 2h', '3s 3c 4s 4c 5s 5c', '3s 3c 4s 4c 5s 5c 6s 6c']) {
    const play = combination(ids);
    const { root, layers, effects } = table();
    const animations = animatePlayEffects(root, play);
    assert.equal(layers.size, 1);
    const [layer] = layers;
    assert.equal(layer.attributes.get('aria-hidden'), 'true');
    assert.deepEqual(layer.style, { width: '128px', height: '126px' });
    assert.equal(animations.length, effects.length);
    assert.equal(effects.filter(e => e.part.className === 'impact-ring').length, 1);
    const sparks = effects.filter(e => e.part.className === 'impact-spark');
    assert.ok(sparks.length >= 2);
    assert.ok(sparks.some(e => parseFloat(e.part.style.left) < 50));
    assert.ok(sparks.some(e => parseFloat(e.part.style.left) > 50));
    for (const { delay, frames } of effects) {
      assert.equal(delay, LANDING + (play.cards.length - 1) * CARD_STEP);
      assert.notEqual(frames[0].transform, frames.at(-1)?.transform);
      assert.equal(frames.at(-1)?.opacity, 0);
    }
    animations.forEach(animation => animation.finish());
    await Promise.all(animations.map(animation => animation.finished));
    assert.equal(layers.size, 0);
  }
});

test('straight accents travel left to right with a bounded stagger even on a 12-card run', async () => {
  for (const ids of ['3s 4s 5s 6s 7s', '3s 4s 5s 6s 7s 8s 9s 10s Js Qs Ks As']) {
    const play = combination(ids);
    const { root, effects, layers } = table();
    const animations = animatePlayEffects(root, play);
    assert.equal(effects.length, play.cards.length);
    const landing = LANDING + (play.cards.length - 1) * CARD_STEP;
    assert.equal(effects[0].delay, landing);
    effects.forEach(({ part, delay, duration }, i) => {
      assert.equal(part.className, 'straight-glint');
      assert.ok(delay + duration <= landing + 500);
      if (i === 0) return;
      assert.ok(delay > effects[i - 1].delay);
      assert.ok(parseFloat(part.style.left) > parseFloat(effects[i - 1].part.style.left));
    });
    animations.forEach(animation => animation.cancel());
    await Promise.allSettled(animations.map(animation => animation.finished));
    assert.equal(layers.size, 0);
  }
});

test('a single two only flashes and survives cleanup of a previous interrupted bomb', async () => {
  const { root, effects, layers } = table();
  const bomb = animatePlayEffects(root, combination('3s 3c 3d 3h'));
  const [oldLayer] = layers;
  const flash = animatePlayEffects(root, combination('2s'));
  assert.equal(flash.length, 1);
  const effect = effects.at(-1)!;
  assert.equal(effect.part.className, 'two-flash');
  assert.equal(effect.delay, LANDING);
  assert.ok(effect.frames.some(frame => Number(frame.opacity) > 0));
  assert.ok(effect.frames.every(frame => frame.transform === undefined));

  bomb[0].finish();
  await bomb[0].finished;
  assert.equal(layers.size, 2);
  bomb.slice(1).forEach(animation => animation.cancel());
  await Promise.allSettled(bomb.map(animation => animation.finished));
  assert.equal(layers.has(oldLayer), false);
  assert.equal(layers.size, 1);
  flash[0].cancel();
  await Promise.allSettled([flash[0].finished]);
  assert.equal(layers.size, 0);
});
