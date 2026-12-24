import type { Server } from 'socket.io';
import type { Room } from '../rooms/room.js';

// Every authenticated tab joins the same private channel.
export function playerChannel(playerId: string): string {
  return `player:${playerId}`;
}

export function broadcastGameState(
  io: Server,
  room: Room,
  event: 'game_started' | 'game_state_updated' = 'game_state_updated',
): void {
  for (const id of room.getPlayerIds()) {
    const state = room.getGameStateForPlayer(id);
    if (state) io.to(playerChannel(id)).emit(event, state);
  }

  if (room.isGameOver()) {
    io.to(room.code).emit('game_ended', { finishOrder: room.getFinishOrder() });
  }
}
