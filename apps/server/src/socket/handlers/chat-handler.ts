import type { Server, Socket } from 'socket.io';
import { ChatMessageSchema } from '@tienlen/shared';
import type { RoomManager } from '../../rooms/room-manager.js';
import { sanitizeString } from '../../utils/sanitize.js';
import { chatLimiter } from '../rate-limiter.js';

export function registerChatHandlers(
  io: Server,
  socket: Socket,
  roomManager: RoomManager,
): void {
  const userId = socket.data.userId as string;

  socket.on('send_reaction', data => {
    const room = roomManager.getRoomForPlayer(userId);
    const reaction = room?.react(userId, data?.matchId, data?.kind);
    if (room && reaction) io.to(room.code).emit('table_reaction', reaction);
  });

  socket.on('send_heart', (data, callback) => {
    const room = roomManager.getRoomForPlayer(userId);
    const heart = room?.sendHeart(userId, data?.matchId);
    if (room && heart) io.to(room.code).emit('table_heart', heart);
    if (typeof callback === 'function') callback({ success: !!heart });
  });

  socket.on('chat_message', (data, callback) => {
    try {
      // Rate limit
      if (!chatLimiter.consume(socket.id)) {
        return callback?.({ error: 'Sending messages too quickly' });
      }

      const parsed = ChatMessageSchema.safeParse(data);
      if (!parsed.success) {
        return callback?.({ error: 'Invalid message' });
      }

      const room = roomManager.getRoomForPlayer(userId);
      const player = room?.getPlayer(userId);
      if (room?.publicMatch) return callback?.({ error: 'Text chat is private to family rooms' });
      if (!room || !player) return callback?.({ error: 'Not in a room' });

      const sanitizedMessage = sanitizeString(parsed.data.message, 200);
      if (sanitizedMessage.length === 0) return;

      io.to(room.code).emit('chat_message', {
        playerId: userId,
        playerName: player.name,
        message: sanitizedMessage,
        timestamp: Date.now(),
      });

      callback?.({ success: true });
    } catch (err: any) {
      callback?.({ error: err.message ?? 'Failed to send message' });
    }
  });
}
