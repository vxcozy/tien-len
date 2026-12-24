import type { PlayerState } from '@tienlen/shared';
import type { SeatPosition } from '@/constants/seat-positions';
import { Avatar } from './avatar';

interface PlayerSeatProps {
  player: PlayerState;
  position: SeatPosition;
  isCurrentTurn: boolean;
}

export function PlayerSeat({ player, position, isCurrentTurn }: PlayerSeatProps) {
  const finished = player.finishPosition !== null;
  const status = finished ? `#${player.finishPosition}` : player.hasPassed ? 'Passed' : player.isLocked ? 'Locked' : null;

  return (
    <div className="seat" aria-current={isCurrentTurn ? 'true' : undefined}
      style={{ left: `${position.x}%`, top: `${position.y}%` }}>
      <div className="relative">
        <Avatar name={player.name} size="sm" className={status ? 'opacity-65' : ''} />
        {!finished && (
          <span className="card-count" aria-label={`${player.handSize} cards left`}>{player.handSize}</span>
        )}
      </div>
      <span title={player.name} className="seat-name">{player.name}</span>
      {status && <span className="absolute top-full rounded-lg bg-background/90 px-2 text-xs font-bold text-gold">{status}</span>}
    </div>
  );
}
