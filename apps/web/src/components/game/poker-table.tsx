'use client';

import { PlayerSeat } from './player-seat';
import { PlayArea } from './play-area';
import { OPPONENT_SEATS } from '@/constants/seat-positions';
import type { PlayerState, Combination } from '@tienlen/shared';

interface PokerTableProps {
  players: PlayerState[];
  currentPlayerId: string;
  myPlayerId: string;
  currentCombination: Combination | null;
  lastPlayedBy: string | null;
}

export function PokerTable({
  players,
  currentPlayerId,
  myPlayerId,
  currentCombination,
  lastPlayedBy,
}: PokerTableProps) {
  // Rotate players so "me" is always at position 0 (bottom center)
  const myIndex = players.findIndex(p => p.id === myPlayerId);
  const rotated = myIndex >= 0
    ? [...players.slice(myIndex), ...players.slice(0, myIndex)]
    : players;

  const positions = OPPONENT_SEATS[players.length];

  return (
    <div className="table-stage" data-seats={players.length}>
      <div className="table-rim" aria-hidden="true">
        <div className="felt-texture">
          <div className="felt-diamond" />
        </div>
      </div>
      <PlayArea
        leadName={currentPlayerId === myPlayerId ? 'Your lead' : `${players.find(p => p.id === currentPlayerId)?.name} leads`}
        combination={currentCombination}
        lastPlayedBy={lastPlayedBy}
        playerNames={Object.fromEntries(players.map(p => [p.id, p.name]))}
      />

      <div className="seat-area">
        {rotated.slice(1).map((player, i) => (
          <PlayerSeat
            key={player.id}
            player={player}
            position={positions[i]}
            isCurrentTurn={player.id === currentPlayerId}
          />
        ))}
      </div>
    </div>
  );
}
