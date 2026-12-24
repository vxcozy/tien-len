'use client';

import { motion } from 'framer-motion';

interface PlayingCardProps {
  handCardId?: string;
  rank: string;
  suit: 'hearts' | 'diamonds' | 'clubs' | 'spades';
  faceUp?: boolean;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const SUIT_SYMBOLS = {
  hearts: '\u2665',
  diamonds: '\u2666',
  clubs: '\u2663',
  spades: '\u2660',
};

export const SUIT_COLORS = {
  hearts: 'text-card-red',
  diamonds: 'text-card-red',
  clubs: 'text-card-black',
  spades: 'text-card-black',
};

const SIZES = {
  sm: { card: 'w-10 h-14', rank: 'text-[10px]', suit: 'text-xs', center: 'text-lg', radius: 'rounded-lg', pad: 'p-1' },
  md: { card: 'w-16 h-[5.5rem]', rank: 'text-xs max-[360px]:text-[10px]', suit: 'text-sm', center: 'text-2xl', radius: 'rounded-lg', pad: 'p-1 max-[360px]:px-0.5' },
  lg: { card: 'w-20 h-28', rank: 'text-sm', suit: 'text-base', center: 'text-3xl', radius: 'rounded-xl', pad: 'p-1.5' },
  xl: { card: 'w-20 h-[7.5rem]', rank: 'text-sm', suit: 'text-base', center: 'text-4xl', radius: 'rounded-xl', pad: 'p-1.5' },
};

export function PlayingCard({
  handCardId,
  rank,
  suit,
  faceUp = true,
  selected = false,
  disabled = false,
  onClick,
  size = 'md',
}: PlayingCardProps) {
  const s = SIZES[size];
  const suitSymbol = SUIT_SYMBOLS[suit];
  const suitColor = SUIT_COLORS[suit];

  const Card = onClick ? motion.button : motion.div;
  return (
    <Card
      aria-label={faceUp ? `${rank} of ${suit}` : 'Face down'}
      aria-pressed={onClick ? selected : undefined}
      disabled={onClick && disabled}
      type={onClick ? 'button' : undefined}
      className={`
        ${s.card} relative ${s.radius} block ${onClick ? 'cursor-pointer' : ''} select-none flex-shrink-0
        ${disabled ? 'cursor-not-allowed' : ''}
        ${selected
          ? 'ring-2 ring-yellow-400 shadow-[0_0_16px_rgba(255,193,7,0.6),0_0_4px_rgba(255,193,7,0.3)]'
          : faceUp ? '' : 'shadow-[1px_2px_8px_rgba(0,0,0,0.5)]'
        }
      `}
      onClick={disabled ? undefined : onClick}
      whileHover={!onClick || disabled || selected ? undefined : {
        y: -5,
        rotate: 1,
        transition: { duration: 0.12 },
      }}
      whileTap={!onClick || disabled ? undefined : { scale: 0.97 }}
      animate={{ y: 0 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
    >
      {faceUp ? (
        <span
          data-hand-card={handCardId}
          className={`
            absolute inset-0 ${s.radius}
            bg-gradient-to-br from-white via-card-white to-gray-50
            border-2 border-gray-200 ${s.pad}
            flex flex-col justify-between
            shadow-[1px_2px_8px_rgba(0,0,0,0.5),inset_0_1px_2px_rgba(0,0,0,0.05)]
            ${suitColor}
          `}
        >
          <span className="flex flex-col items-start leading-none">
            <span data-rank className={`${s.rank} font-black`}>{rank}</span>
            <span className={`${s.suit} -mt-0.5`}>{suitSymbol}</span>
          </span>
          <span className={`${s.center} pointer-events-none absolute inset-0 grid place-items-center opacity-25`}>
            {suitSymbol}
          </span>
          <span className="flex flex-col items-start leading-none rotate-180">
            <span className={`${s.rank} font-black`}>{rank}</span>
            <span className={`${s.suit} -mt-0.5`}>{suitSymbol}</span>
          </span>
        </span>
      ) : (
        <span
          className={`absolute inset-0 ${s.radius}
            bg-gradient-to-br from-red-800 via-card-back to-red-950
            border-2 border-red-600/40 overflow-hidden`}
        >
          <span className="absolute inset-0 card-back-pattern" />
          <span
            className="absolute inset-1.5 rounded-sm border border-red-400/20
              flex items-center justify-center"
          >
            <span className="w-5 h-5 rounded-full bg-gold/20 border border-gold/30" />
          </span>
        </span>
      )}
    </Card>
  );
}
