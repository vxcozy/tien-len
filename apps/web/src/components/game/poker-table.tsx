'use client';

import { PlayerSeat } from './player-seat';
import { PlayArea } from './play-area';
import type { BackId } from '../../lib/collection';
import { OPPONENT_SEATS } from '@/constants/seat-positions';
import type { PlayerState, Combination } from '@tienlen/shared';

interface PokerTableProps {
  children?: React.ReactNode;
  players: PlayerState[];
  currentPlayerId: string;
  myPlayerId: string;
  myHandSize?: number;
  solo?: boolean;
  back?: BackId;
  currentCombination: Combination | null;
  lastPlayedBy: string | null;
}

export function PokerTable({
  children,
  players,
  currentPlayerId,
  myPlayerId,
  myHandSize,
  solo = false,
  back = 'ruby',
  currentCombination,
  lastPlayedBy,
}: PokerTableProps) {
  // Rotate players so "me" is always at position 0 (bottom center)
  const myIndex = players.findIndex(p => p.id === myPlayerId);
  const rotated = myIndex >= 0
    ? [...players.slice(myIndex), ...players.slice(0, myIndex)]
    : players;

  const positions = OPPONENT_SEATS[players.length];
  const leaderId = currentCombination ? lastPlayedBy : currentPlayerId;
  const type = currentCombination?.type;
  const bomb = type === 'quad' || type === 'threePairBomb' || type === 'fourPairBomb';
  const local = players[myIndex];
  const localLastCard = local?.isActive && local.finishPosition === null &&
    (myHandSize ?? local.handSize) === 1;

  return (
    <div className="table-stage" data-seats={players.length}>
      <div className="table-rim" aria-hidden="true">
        <div className="felt-texture">
          <div className="felt-diamond" />
        </div>
      </div>
      <PlayArea
        back={back}
        leadName={currentPlayerId === myPlayerId ? 'Your lead' : `${players.find(p => p.id === currentPlayerId)?.name} leads`}
        combination={currentCombination}
        lastPlayedBy={lastPlayedBy}
        playerNames={Object.fromEntries(players.map(p => [p.id, p.name]))}
      />

      <div className="seat-area">
        {rotated.slice(1).map((player, i) => (
          <PlayerSeat
            back={back}
            key={player.id}
            player={player}
            solo={solo}
            leadingPlay={player.id === lastPlayedBy && currentCombination
              ? { id: currentCombination.highCard.id, bomb }
              : undefined}
            position={positions[i]}
            isCurrentTurn={player.id === currentPlayerId}
            isLeading={player.id === leaderId}
            facingBomb={bomb && lastPlayedBy !== null && player.id !== lastPlayedBy}
            facingLastCard={localLastCard && player.id === currentPlayerId}
          />
        ))}
      </div>
      {children}
    </div>
  );
}
