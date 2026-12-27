import { CARD_STEP, DEAL_STEP, LANDING } from './table-feedback';

type Point = { x: number; y: number };
type Origins = Map<string, Point>;

function center(element: Element): Point {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function hand(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>('[data-hand-card]'));
}

// Capture before the store removes accepted cards from the hand.
export function captureHand(root: HTMLElement): Origins {
  return new Map(hand(root).map(card => [card.dataset.handCard!, center(card)]));
}

function translate(x: number, y: number) {
  return `${x}px ${y}px`;
}

// Animate only the actual faces and decorative backs. Hit targets and the
// authoritative hand stay usable while the deal is running.
export function dealCards(root: HTMLElement): Animation[] {
  const pile = root.querySelector('.pile');
  if (!pile) return [];
  const from = center(pile);
  const cards = hand(root);
  const backs = Array.from(root.querySelectorAll<HTMLElement>('.deal-back'));
  const elements = [...cards, ...backs];
  const targets = elements.map(center);
  return elements.map((element, index) => {
    const back = index >= cards.length;
    const target = targets[index];
    const dx = from.x - target.x;
    const dy = from.y - target.y;
    const start = { translate: translate(dx, dy), scale: '.58', rotate: '-18deg', opacity: 0, pointerEvents: 'none' };
    if (back) {
      return element.animate([
        start,
        { opacity: 1, offset: .16 },
        { translate: translate(dx * .1, dy * .1), scale: '1', rotate: '8deg', opacity: 1, offset: .78 },
        { translate: '0px 0px', scale: '.5', rotate: '12deg', opacity: 0 },
      ], {
        duration: 158, iterations: 3, easing: 'ease-out',
        delay: (index - cards.length) * 12,
      });
    }
    // Peel toward the receiving side, then settle without moving the button.
    const twist = Math.max(-22, Math.min(22, dx / 6)) + (index % 2 ? 4 : -4);
    return element.animate([
      { ...start, rotate: twist + 'deg', easing: 'cubic-bezier(.18,.55,.42,1)' },
      { opacity: 1, offset: .2 },
      { translate: '0px 3px', scale: '1.02', rotate: -twist / 10 + 'deg', offset: .78, easing: 'ease-out' },
      { translate: '0px 0px', scale: '1', rotate: '0deg', opacity: 1, pointerEvents: 'none' },
    ], { duration: 216, delay: index * DEAL_STEP, fill: 'backwards' });
  });
}

export function playCards(root: HTMLElement, playerId: string, origins: Origins): Animation[] {
  const seat = Array.from(root.querySelectorAll<HTMLElement>('[data-seat]'))
    .find(element => element.dataset.seat === playerId);
  const source = seat ?? root.querySelector('.hand-dock');
  if (!source) return [];
  const fallback = center(source);
  const cards = Array.from(root.querySelectorAll<HTMLElement>('[data-play-card]'));
  const targets = cards.map(center);
  return cards.map((element, index) => {
    const from = seat ? fallback : origins.get(element.dataset.playCard!) ?? fallback;
    const dx = from.x - targets[index].x;
    const dy = from.y - targets[index].y;
    const tilt = Math.max(-16, Math.min(16, dx / 9)) + (index % 2 ? 3 : -3);
    const lift = Math.min(38, Math.hypot(dx, dy) * .2);
    const duration = LANDING + 65;

    // Sample a parabolic arc so the card keeps travelling through the apex.
    // All distances are relative to the final face, including on a wrapped run.
    const frames: Keyframe[] = [0, .25, .5, .75, 1].map(t => {
      const remaining = (1 - t) * (1 - .4 * t);
      const height = 4 * t * (1 - t);
      return {
        offset: t * LANDING / duration,
        translate: translate(dx * remaining, dy * remaining - lift * height),
        rotate: tilt * remaining + 'deg',
        scale: String(.98 - (seat ? .53 : .18) * remaining + .17 * height),
        opacity: t === 0 ? .65 : 1,
      };
    });
    frames.push(
      { translate: '0px 2px', rotate: -tilt / 12 + 'deg', scale: '1.01', offset: .84, easing: 'ease-out' },
      { translate: '0px 0px', rotate: '0deg', scale: '1', opacity: 1 },
    );
    return element.animate(frames, { duration, delay: index * CARD_STEP, fill: 'backwards' });
  });
}
