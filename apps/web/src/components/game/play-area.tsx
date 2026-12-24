'use client';

import { motion } from 'framer-motion';
import { PlayingCard } from '../card/playing-card';
import type { Combination } from '@tienlen/shared';

interface PlayAreaProps {
  combination: Combination | null;
  leadName: string;
  lastPlayedBy: string | null;
  playerNames: Record<string, string>;
}

const BOMB_TYPES = new Set(['quad', 'threePairBomb', 'fourPairBomb']);

export function PlayArea({ combination, leadName, lastPlayedBy, playerNames }: PlayAreaProps) {
  if (!combination) {
    return (
      <div className="pile text-center">
        <div aria-hidden="true" className="mx-auto mb-2 grid h-16 w-12 -rotate-6 place-items-center rounded-lg border-2 border-dashed border-white/50 text-3xl text-white/70">♠</div>
        <p className="truncate text-sm font-bold">{leadName}</p>
      </div>
    );
  }
  return (
    <div className="pile">
      <div role="group" aria-label="Cards on the table" key={combination.highCard.id}
        style={{ gridTemplateColumns: `repeat(${Math.max(1, Math.ceil(combination.cards.length / 2) - 1)}, minmax(0, 1fr)) 4rem` }}
        className={`played-cards ${BOMB_TYPES.has(combination.type) ? 'animate-bomb-shake' : ''}`}>
        {combination.cards.map((card, i) => (
          <motion.div key={card.id} className="min-w-0 last:shrink-0"
            initial={{ y: 18, scale: 0.86, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            transition={{ delay: i * .018, duration: .18, ease: 'easeOut' }}>
            <PlayingCard rank={card.rank} suit={card.suit} size="md" />
          </motion.div>
        ))}
      </div>
      {lastPlayedBy && <p className="mt-2 truncate text-center text-sm font-semibold">{playerNames[lastPlayedBy]}</p>}
    </div>
  );
}
