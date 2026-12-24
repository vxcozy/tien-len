'use client';

import type { HandProps } from './card-fan';
import { SUIT_COLORS, SUIT_SYMBOLS } from './playing-card';

export function CardGrid({ cards, selectedCardIds, onToggleSelect, disabled }: HandProps) {
  return (
    <div role="group" aria-label="Hand cards" className="card-grid">
      {cards.map(({ id, suit, rank }) => (
        <button type="button" key={id} disabled={disabled}
          aria-label={`${rank} of ${suit}`}
          aria-pressed={selectedCardIds.has(id)}
          onClick={() => onToggleSelect?.(id)}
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
