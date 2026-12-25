import type { Card } from '@tienlen/shared';

type Bounds = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>;

export interface Swipe {
  cards: Card[];
  selected: Set<string>;
  bounds: Bounds[];
  start: number;
  x: number;
  pointerId: number;
  captureOwner: EventTarget;
  dragging: boolean;
}

export function matchesSwipe(swipe: Swipe, event: Pick<PointerEvent, 'pointerId' | 'type' | 'target'>) {
  if (event.pointerId !== swipe.pointerId) return false;
  // A touched rank or suit can lose implicit capture to the button. Its
  // lostpointercapture bubbles through the grid while the swipe is still active.
  return event.type !== 'lostpointercapture' || event.target === swipe.captureOwner;
}

// null leaves the native tap alone. An empty range cancels a drag.
export function swipeChanges(swipe: Swipe, x: number, y: number): string[] | null {
  const { cards, selected, bounds, start } = swipe;
  const origin = bounds[start];
  if (y < origin.top || y >= origin.bottom) return [];

  // Rows may have different lengths and are centered independently.
  const end = bounds.findIndex(rect =>
    rect.top === origin.top && x >= rect.left && x < rect.right);
  if (end < 0) return [];
  if (!swipe.dragging && (end === start || Math.abs(x - swipe.x) < 10)) return null;

  const removing = selected.has(cards[start].id);
  return cards.slice(Math.min(start, end), Math.max(start, end) + 1)
    .map(card => card.id)
    .filter(id => selected.has(id) === removing);
}
