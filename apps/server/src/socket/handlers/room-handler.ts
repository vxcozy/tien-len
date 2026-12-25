import type { Server, Socket } from 'socket.io';
import { CreateRoomSchema, JoinRoomSchema, RoomSettingsSchema, KickPlayerSchema } from '@tienlen/shared';
import type { RoomManager } from '../../rooms/room-manager.js';
import { sanitizeName } from '../../utils/sanitize.js';
import { joinLimiter } from '../rate-limiter.js';
import { broadcastGameState, playerChannel } from '../room-events.js';

export function registerRoomHandlers(
  io: Server,
  socket: Socket,
  roomManager: RoomManager,
): void {
  const userId = socket.data.userId as string;
  const userName = socket.data.name as string;

  socket.on('create_room', (data, callback) => {
    try {
      const parsed = CreateRoomSchema.safeParse(data);
      if (!parsed.success) {
        return callback?.({ error: 'Invalid request' });
      }

      const name = sanitizeName(parsed.data.playerName ?? userName);
      const room = roomManager.createRoom(userId, name);
      room.updateSettings(parsed.data.settings);

      io.in(playerChannel(userId)).socketsJoin(room.code);
      callback?.({ code: room.code, room: room.getState() });
      io.to(room.code).emit('room_updated', room.getState());
    } catch (err: any) {
      callback?.({ error: err.message ?? 'Failed to create room' });
    }
  });

  socket.on('join_room', (data, callback) => {
    try {
      const parsed = JoinRoomSchema.safeParse(data);
      if (!parsed.success) {
        return callback?.({ error: 'Invalid request' });
      }

      // Rate limit join attempts (anti brute-force)
      if (!joinLimiter.consume(socket.id)) {
        return callback?.({ error: 'Too many attempts. Try again later.' });
      }

      if (parsed.data.tableForTwo && !roomManager.getRoom(parsed.data.code)?.getSettings().tableForTwo) {
        return callback?.({ error: 'This invitation has expired. Ask for a new link.' });
      }
      const name = sanitizeName(parsed.data.playerName ?? userName);
      const room = roomManager.joinRoom(parsed.data.code, userId, name);
      if (parsed.data.tableForTwo && parsed.data.playerName) {
        room.renameWaitingPlayer(userId, name);
      }

      io.in(playerChannel(userId)).socketsJoin(room.code);
      callback?.({ room: room.getState() });
      io.to(room.code).emit('room_updated', room.getState());
    } catch (err: any) {
      callback?.({ error: err.message ?? 'Failed to join room' });
    }
  });

  socket.on('leave_room', (_, callback) => {
    try {
      const room = roomManager.getRoomForPlayer(userId);
      if (!room) return callback?.({ error: 'Not in a room' });

      roomManager.removePlayerFromCurrentRoom(userId);
      callback?.({ success: true });
    } catch (err: any) {
      callback?.({ error: err.message ?? 'Failed to leave room' });
    }
  });

  socket.on('toggle_ready', (_, callback) => {
    try {
      const room = roomManager.getRoomForPlayer(userId);
      if (!room) return callback?.({ error: 'Not in a room' });

      const player = room.getPlayer(userId);
      if (!player) return callback?.({ error: 'Player not found' });

      room.setReady(userId, !player.isReady);
      callback?.({ success: true });
      io.to(room.code).emit('room_updated', room.getState());
    } catch (err: any) {
      callback?.({ error: err.message ?? 'Failed to toggle ready' });
    }
  });

  socket.on('update_settings', (data, callback) => {
    try {
      const room = roomManager.getRoomForPlayer(userId);
      if (!room) return callback?.({ error: 'Not in a room' });
      if (room.hostId !== userId) return callback?.({ error: 'Only the host can change settings' });

      const parsed = RoomSettingsSchema.safeParse(data);
      if (!parsed.success) return callback?.({ error: 'Invalid settings' });

      room.updateSettings(parsed.data.settings);
      callback?.({ success: true });
      io.to(room.code).emit('room_updated', room.getState());
    } catch (err: any) {
      callback?.({ error: err.message ?? 'Failed to update settings' });
    }
  });

  socket.on('kick_player', (data, callback) => {
    try {
      const parsed = KickPlayerSchema.safeParse(data);
      if (!parsed.success) return callback?.({ error: 'Invalid request' });

      roomManager.kickPlayer(userId, parsed.data.playerId);
      callback?.({ success: true });
    } catch (err: any) {
      callback?.({ error: err.message ?? 'Failed to kick player' });
    }
  });

  socket.on('start_game', (_, callback) => {
    try {
      const room = roomManager.getRoomForPlayer(userId);
      if (!room) return callback?.({ error: 'Not in a room' });
      if (room.hostId !== userId) return callback?.({ error: 'Only the host can start the game' });

      room.startGame();
      callback?.({ success: true });

      io.to(room.code).emit('room_updated', room.getState());
      broadcastGameState(io, room, 'game_started');
    } catch (err: any) {
      callback?.({ error: err.message ?? 'Failed to start game' });
    }
  });
}
