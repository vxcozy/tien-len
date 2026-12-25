'use client';

import { PlayingCard } from '../card/playing-card';
import { CardBack } from '../collection/card-back';
import type { BackId } from '../../lib/collection';
import type { Combination } from '@tienlen/shared';

interface PlayAreaProps {
  back: BackId;
  combination: Combination | null;
  leadName: string;
  lastPlayedBy: string | null;
  playerNames: Record<string, string>;
}

export function PlayArea({ back, combination, leadName, lastPlayedBy, playerNames }: PlayAreaProps) {
  if (!combination) {
    return (
      <div className="pile text-center">
        <div aria-hidden="true" className="pile-deck"><CardBack back={back} /></div>
        <p className="truncate text-sm font-bold">{leadName}</p>
      </div>
    );
  }
  return (
    <div className="pile">
      <div role="group" aria-label="Cards on the table" key={combination.highCard.id}
        style={{ gridTemplateColumns: `repeat(${Math.max(1, Math.ceil(combination.cards.length / 2) - 1)}, minmax(0, 1fr)) 4rem` }}
        className="played-cards">
        {combination.cards.map(card => (
          <div key={card.id} className="min-w-0 last:shrink-0">
            <div data-play-card={card.id} className="w-16">
              <PlayingCard rank={card.rank} suit={card.suit} size="md" />
            </div>
          </div>
        ))}
      </div>
      {lastPlayedBy && <p className="mt-2 truncate text-center text-sm font-semibold">{playerNames[lastPlayedBy]}</p>}
    </div>
  );
}
