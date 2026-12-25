import type { PlayerState } from '@tienlen/shared';
import type { SeatPosition } from '@/constants/seat-positions';
import { Avatar, type AvatarMood } from './avatar';
import type { BackId } from '../../lib/collection';
import { CardBack } from '../collection/card-back';
import { rivalFor } from '../../lib/rivalries';

interface PlayerSeatProps {
  back: BackId;
  player: PlayerState;
  position: SeatPosition;
  isCurrentTurn: boolean;
  solo?: boolean;
  leadingPlay?: { id: string; bomb: boolean };
  isLeading?: boolean;
  facingBomb?: boolean;
  facingLastCard?: boolean;
}

function seatMood({ player, isLeading, facingBomb, facingLastCard }: PlayerSeatProps): AvatarMood {
  if (player.finishPosition !== null) return 'happy';
  if (!player.isActive) return 'idle';
  if (player.hasPassed || player.isLocked) return 'passed';
  if (facingBomb) return 'shocked';
  if (player.handSize === 1) return 'last-card';
  if (facingLastCard) return 'worried';
  if (isLeading) return 'leading';
  return 'idle';
}

// A flash, a crescent, or a pair of glints beside the portrait.
const marks = {
  bold: 'M11 1 3 13h6l-1 8L19 8h-7l3-7Z',
  careful: 'M16 2a10 10 0 1 0 4 15A10 10 0 0 1 16 2Z',
  balanced: 'M8 4Q9 12 15 13Q9 14 8 21Q7 14 1 13Q7 12 8 4ZM17 1Q18 5 21 6Q18 7 17 11Q16 7 13 6Q16 5 17 1Z',
};

export function PlayerSeat(props: PlayerSeatProps) {
  const { player, position, isCurrentTurn } = props;
  const finished = player.finishPosition !== null;
  const status = finished ? `#${player.finishPosition}` : player.hasPassed ? 'Passed' : player.isLocked ? 'Locked' : null;
  const rival = props.solo && player.isActive && !finished && player.handSize > 0
    ? rivalFor(player.name) : undefined;
  const lastCard = !!rival && player.handSize === 1;
  const play = props.leadingPlay;
  const reaction = rival && !status && play && (lastCard || play.bomb);

  return (
    <div className="seat" data-seat={player.id} aria-current={isCurrentTurn ? 'true' : undefined}
      style={{ left: `${position.x}%`, top: `${position.y}%` }}>
      <div className="relative">
        <span aria-hidden="true" className="deal-back"><CardBack back={props.back} /></span>
        <Avatar name={player.name} size="sm" mood={seatMood(props)} className={status ? 'opacity-65' : ''} />
        {!finished && (
          <span className="card-count" role="img" data-last-card={lastCard || undefined}
            aria-hidden={lastCard || undefined}
            aria-label={player.handSize === 1 ? '1 card left' : `${player.handSize} cards left`}>{player.handSize}</span>
        )}
      </div>
      <span title={player.name} className="seat-name">{player.name}</span>
      {status && <span className="absolute top-full rounded-lg bg-background/90 px-2 text-xs font-bold text-gold">{status}</span>}
      {rival && (
        <span className="sr-only" role="status" aria-atomic="true">
          {lastCard && `${player.name} has 1 card left.`}
        </span>
      )}
      {reaction && (
        <span key={play.id} className="rival-reaction" data-style={rival.style}
          data-rival-reaction={lastCard ? 'last-card' : 'bomb'}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22">
            <path d={marks[rival.style]} fill="currentColor" stroke="var(--background)" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
          <span className="rival-quip">{rival.quip}</span>
          <span className="sr-only">{rival.tell}</span>
        </span>
      )}
    </div>
  );
}
