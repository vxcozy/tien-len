import type { PlayerState } from '@tienlen/shared';
import type { SeatPosition } from '@/constants/seat-positions';
import { Avatar, type AvatarMood } from './avatar';
import type { BackId } from '../../lib/collection';
import { CardBack } from '../collection/card-back';

interface PlayerSeatProps {
  back: BackId;
  player: PlayerState;
  position: SeatPosition;
  isCurrentTurn: boolean;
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

export function PlayerSeat(props: PlayerSeatProps) {
  const { player, position, isCurrentTurn } = props;
  const finished = player.finishPosition !== null;
  const status = finished ? `#${player.finishPosition}` : player.hasPassed ? 'Passed' : player.isLocked ? 'Locked' : null;

  return (
    <div className="seat" data-seat={player.id} aria-current={isCurrentTurn ? 'true' : undefined}
      style={{ left: `${position.x}%`, top: `${position.y}%` }}>
      <div className="relative">
        <span aria-hidden="true" className="deal-back"><CardBack back={props.back} /></span>
        <Avatar name={player.name} size="sm" mood={seatMood(props)} className={status ? 'opacity-65' : ''} />
        {!finished && (
          <span className="card-count" aria-label={`${player.handSize} cards left`}>{player.handSize}</span>
        )}
      </div>
      <span title={player.name} className="seat-name">{player.name}</span>
      {status && <span className="absolute top-full rounded-lg bg-background/90 px-2 text-xs font-bold text-gold">{status}</span>}
    </div>
  );
}
