'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cardSpacing } from './card-spacing';
import { PlayingCard } from './playing-card';
import type { Card } from '@tienlen/shared';

export interface HandProps {
  cards: Card[];
  selectedCardIds: Set<string>;
  onToggleSelect?: (cardId: string) => void;
  disabled?: boolean;
}

interface CardFanProps extends HandProps {
  maxFanAngle?: number;
  size?: 'sm' | 'md' | 'lg';
}

export function CardFan({
  cards,
  selectedCardIds,
  onToggleSelect,
  maxFanAngle = 30,
  size = 'md',
  disabled = false,
}: CardFanProps) {
  const n = cards.length;
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(container.current!);
    return () => observer.disconnect();
  }, []);

  const angleStep = Math.min(maxFanAngle / Math.max(n - 1, 1), 5);
  const totalAngle = angleStep * (n - 1);
  const spacing = cardSpacing(width, n, size, totalAngle);

  return (
    <div
      ref={container}
      role="group"
      aria-label="Hand cards"
      className="relative isolate mb-5 flex items-end justify-center"
      style={{ height: size === 'lg' ? 140 : size === 'md' ? 100 : 70 }}
    >
      <AnimatePresence>
        {cards.map((card, i) => {
          const isSelected = selectedCardIds.has(card.id);

          // Fan geometry
          const angle = -totalAngle / 2 + i * angleStep;
          const xOffset = (i - (n - 1) / 2) * spacing;

          // Subtle arc
          const normalizedPos = n > 1 ? (i - (n - 1) / 2) / ((n - 1) / 2) : 0;
          const yOffset = normalizedPos * normalizedPos * 15;

          return (
            <motion.div
              key={card.id}
              className="absolute origin-bottom"
              style={{ zIndex: i }}
              initial={{ y: -30, opacity: 0, rotate: -8, x: 0 }}
              animate={{
                x: xOffset,
                y: isSelected ? yOffset - 21 : yOffset,
                rotate: angle,
                opacity: 1,
              }}
              exit={{ y: 80, opacity: 0, scale: 0.8 }}
              transition={{
                type: 'spring',
                stiffness: 350,
                damping: 28,
                opacity: { duration: .14, delay: i * .015 },
              }}
            >
              <PlayingCard
                rank={card.rank}
                suit={card.suit}
                selected={isSelected}
                disabled={disabled}
                onClick={() => onToggleSelect?.(card.id)}
                size={size}
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
