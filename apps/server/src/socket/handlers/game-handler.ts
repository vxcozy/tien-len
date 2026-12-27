import type { Server, Socket } from 'socket.io';
import { PlayCardsSchema } from '@tienlen/shared';
import type { RoomManager } from '../../rooms/room-manager.js';
import { gameActionLimiter } from '../rate-limiter.js';
import { broadcastGameState } from '../room-events.js';

export function registerGameHandlers(
  io: Server,
  socket: Socket,
  roomManager: RoomManager,
): void {
  const userId = socket.data.userId as string;

  socket.on('play_cards', (data, callback) => {
    try {
      // Rate limit
      if (!gameActionLimiter.consume(socket.id)) {
        return callback?.({ error: 'Too many actions. Slow down.' });
      }

      const parsed = PlayCardsSchema.safeParse(data);
      if (!parsed.success) {
        return callback?.({ error: 'Invalid request' });
      }

      const room = roomManager.getRoomForPlayer(userId);
      if (!room) return callback?.({ error: 'Not in a room' });
      if (!room.isGameInProgress()) return callback?.({ error: 'No game in progress' });

      room.playCards(userId, parsed.data.cardIds);
      callback?.({ success: true });
      broadcastGameState(io, room);
      if (room.isGameOver()) io.to(room.code).emit('room_updated', room.getState());
    } catch (err: any) {
      callback?.({ error: err.message ?? 'Invalid play' });
    }
  });

  socket.on('pass', (_, callback) => {
    try {
      // Rate limit
      if (!gameActionLimiter.consume(socket.id)) {
        return callback?.({ error: 'Too many actions. Slow down.' });
      }

      const room = roomManager.getRoomForPlayer(userId);
      if (!room) return callback?.({ error: 'Not in a room' });
      if (!room.isGameInProgress()) return callback?.({ error: 'No game in progress' });

      room.pass(userId);
      callback?.({ success: true });
      broadcastGameState(io, room);
      if (room.isGameOver()) io.to(room.code).emit('room_updated', room.getState());
    } catch (err: any) {
      callback?.({ error: err.message ?? 'Cannot pass' });
    }
  });

  socket.on('date_ready', (data, callback) => {
    if (typeof callback !== 'function') return;
    if (!gameActionLimiter.consume(socket.id)) return callback({ error: 'Too many actions. Slow down.' });
    const room = roomManager.getRoomForPlayer(userId);
    if (!room) return callback({ error: 'Not in a room' });
    try {
      const started = room.setDateReady(userId, data?.matchId, data?.ready);
      callback({ success: true });
      if (started) broadcastGameState(io, room, 'game_started');
      io.to(room.code).emit('room_updated', room.getState());
    } catch (err) {
      callback({ error: err instanceof Error ? err.message : 'Failed to start next hand' });
    }
  });

  socket.on('request_rematch', (_, callback) => {
    try {
      const room = roomManager.getRoomForPlayer(userId);
      if (!room) return callback?.({ error: 'Not in a room' });
      room.endGame(userId);
      callback?.({ success: true });
      const state = room.getState();
      io.to(room.code).emit('rematch_started', state);
      io.to(room.code).emit('room_updated', state);
    } catch (err: any) {
      callback?.({ error: err.message ?? 'Failed to request rematch' });
    }
  });
}
