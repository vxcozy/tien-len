import type { Combination } from '@tienlen/shared';
import { lastLanding } from './table-feedback';

export function animatePlayEffects(root: HTMLElement, combination: Combination): Animation[] {
  const { type, cards, highCard } = combination;
  const bomb = type === 'quad' || type === 'threePairBomb' || type === 'fourPairBomb';
  const straight = type === 'sequence' && cards.length >= 5;
  const two = type === 'single' && highCard.rank === '2';
  if (!bomb && !straight && !two) return [];

  const group = root.querySelector<HTMLElement>('.pile > .played-cards');
  const pile = group?.parentElement;
  if (!group || !pile) return [];

  // The grid counts direct children to decide when to wrap. Keep the effects
  // outside it and measure its resting size, independent of flight and shake.
  const layer = root.ownerDocument.createElement('div');
  layer.className = 'play-effects';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.width = group.offsetWidth + 'px';
  layer.style.height = group.offsetHeight + 'px';

  const delay = lastLanding(combination);
  const animations: Animation[] = [];
  function pulse(name: string, frames: Keyframe[], duration: number, stagger = 0) {
    const part = root.ownerDocument.createElement('span');
    part.className = name;
    layer.append(part);
    animations.push(part.animate(frames, {
      duration, delay: delay + stagger, easing: 'ease-out', fill: 'backwards',
    }));
    return part;
  }

  if (bomb) {
    pulse('impact-ring', [
      { transform: 'scale(.72)', opacity: 0 },
      { transform: 'scale(.94)', opacity: 1, offset: .36 },
      { transform: 'scale(1)', opacity: 0 },
    ], 330);

    // Spray from both shoulders of the pile, clear of the name below.
    for (const side of [-1, 1]) {
      for (const [x, y, dx, dy] of [
        [12, 0, 6, -24], [35, 0, 13, -17], [50, 4, 19, -16],
        [50, 32, 24, -6], [50, 67, 17, 6],
      ]) {
        const spark = pulse('impact-spark', [
          { transform: 'translate(0, 0) scale(.4)', opacity: 0 },
          { opacity: 1, offset: .18 },
          { transform: `translate(${side * dx}px, ${dy}px) scale(1)`, opacity: 0 },
        ], 280 + Math.abs(dy) * 4);
        spark.style.left = 50 + side * x + '%';
        spark.style.top = y + '%';
      }
    }
  } else if (straight) {
    // Keep even a full run under half a second and above the first row.
    for (let i = 0; i < cards.length; i++) {
      const progress = i / (cards.length - 1);
      const glint = pulse('straight-glint', [
        { transform: 'translateY(0) scale(.5)', opacity: 0 },
        { transform: 'translateY(-9px) scale(1)', opacity: 1, offset: .4 },
        { transform: 'translateY(-17px) scale(.3)', opacity: 0 },
      ], 210, progress * 220);
      glint.style.left = 4 + progress * 92 + '%';
    }
  } else {
    pulse('two-flash', [
      { opacity: 0 }, { opacity: .9, offset: .25 }, { opacity: 0 },
    ], 240);
  }

  pile.append(layer);
  // Cancellation rejects finished. Each play removes only its own layer.
  void Promise.allSettled(animations.map(animation => animation.finished)).then(() => layer.remove());
  return animations;
}
