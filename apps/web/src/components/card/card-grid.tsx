'use client';

import { useRef, useState, type PointerEvent } from 'react';
import type { HandProps } from './card-fan';
import { matchesSwipe, swipeChanges, type Swipe } from './card-swipe';
import { SUIT_COLORS, SUIT_SYMBOLS } from './playing-card';

type GridProps = HandProps & { onToggleRange?: (ids: string[]) => void };

export function CardGrid({ cards, selectedCardIds, onToggleSelect, onToggleRange, disabled }: GridProps) {
  const swipe = useRef<Swipe | null>(null);
  const suppressClick = useRef(false);
  const [preview, setPreview] = useState<string[]>([]);

  function begin(event: PointerEvent<HTMLButtonElement>, start: number) {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick.current = false;
    if (disabled || !onToggleRange) return;
    const button = event.currentTarget;
    button.setPointerCapture(event.pointerId);
    swipe.current = {
      cards, selected: selectedCardIds, start, x: event.clientX, pointerId: event.pointerId,
      captureOwner: button,
      bounds: Array.from(button.parentElement!.children, child => child.getBoundingClientRect()),
      dragging: false,
    };
  }

  function cancel(event: PointerEvent) {
    if (!swipe.current || !matchesSwipe(swipe.current, event)) return;
    swipe.current = null;
    suppressClick.current = true;
    setPreview([]);
  }

  function track(event: PointerEvent) {
    const current = swipe.current;
    if (!current || !matchesSwipe(current, event)) return;
    if (disabled || current.cards !== cards || current.selected !== selectedCardIds) {
      cancel(event);
      return;
    }
    const changes = swipeChanges(current, event.clientX, event.clientY);
    if (event.type === 'pointerup') {
      swipe.current = null;
      suppressClick.current = changes !== null;
      setPreview([]);
      if (changes?.length) onToggleRange?.(changes);
    } else if (changes !== null) {
      current.dragging = true;
      setPreview(previous => previous.length === changes.length &&
        previous.every((id, i) => id === changes[i]) ? previous : changes);
    }
  }

  return (
    <div role="group" aria-label="Hand cards" className="card-grid"
      onPointerMove={track} onPointerUp={track} onPointerCancel={cancel} onLostPointerCapture={cancel}>
      {cards.map(({ id, suit, rank }, index) => (
        <button type="button" key={id} disabled={disabled}
          aria-label={`${rank} of ${suit}`}
          aria-pressed={selectedCardIds.has(id) !== (!disabled && preview.includes(id))}
          onPointerDown={event => begin(event, index)}
          onClick={event => {
            if (!suppressClick.current || event.detail === 0) onToggleSelect?.(id);
          }}
          className={`${SUIT_COLORS[suit]} ${disabled ? 'cursor-not-allowed' : ''}`}>
          <span className="grid-face" data-hand-card={id}>
            <span data-rank className="text-lg font-extrabold leading-none">{rank}</span>
            <span className="text-xl leading-none">{SUIT_SYMBOLS[suit]}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
