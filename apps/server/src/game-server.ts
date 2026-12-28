import http from 'node:http';
import { Server } from 'socket.io';
import { config } from './config.js';
import { PlayerRecords } from './player-records.js';
import { Matchmaker } from './rooms/matchmaker.js';
import { RoomManager } from './rooms/room-manager.js';
import { authMiddleware } from './socket/auth-middleware.js';
import { registerRoomHandlers } from './socket/handlers/room-handler.js';
import { registerGameHandlers } from './socket/handlers/game-handler.js';
import { registerChatHandlers } from './socket/handlers/chat-handler.js';
import { gameActionLimiter, chatLimiter, joinLimiter } from './socket/rate-limiter.js';
import { broadcastGameState, playerChannel } from './socket/room-events.js';

export function createGameServer(handleWeb?: http.RequestListener) {
  const server = http.createServer((req, res) => {
    // Health check endpoint
    if (req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', rooms: roomManager.getRoomCount() }));
      return;
    }

    if (handleWeb) {
      handleWeb(req, res);
      return;
    }
    res.writeHead(404);
    res.end();
  });

  const io = new Server(server, {
    cors: {
      origin: config.CORS_ORIGIN.split(',').map(s => s.trim()),
      methods: ['GET', 'POST'],
    },
    transports: ['polling', 'websocket'],
    allowUpgrades: true,
    pingTimeout: 20_000,
    pingInterval: 10_000,
  });

  const records = new PlayerRecords(process.env.PLAYER_DB ?? 'players.sqlite');
  const roomManager = new RoomManager((room, playerId, reason, wasPlaying) => {
    const channel = playerChannel(playerId);
    io.in(channel).socketsLeave(room.code);
    if (reason === 'kick') {
      io.to(channel).emit('player_kicked', { playerId });
    } else if (reason === 'timeout') {
      io.to(room.code).emit('player_disconnected_timeout', { playerId });
    } else {
      io.to(channel).emit('room_closed');
    }

    if (room.isEmpty() || reason === 'expired') return;
    io.to(room.code).emit('room_updated', room.getState());
    if (wasPlaying) broadcastGameState(io, room);
  }, room => {
    broadcastGameState(io, room);
    if (room.isGameOver()) io.to(room.code).emit('room_updated', room.getState());
  }, room => records.settle(room.publicResult()),
  (match, players, stake) => records.reserve(match, players, stake));

  const queue = new Matchmaker(roomManager, room => {
    for (const id of room.getPlayerIds()) io.in(playerChannel(id)).socketsJoin(room.code);
    io.to(room.code).emit('room_updated', room.getState());
    broadcastGameState(io, room, 'game_started');
  }, records);

  // Authentication middleware
  io.use(authMiddleware);

  // Connection handling
  io.on('connection', (socket) => {
    const userId = socket.data.userId as string;
    const userName = socket.data.name as string;
    console.log(`[connect] ${userName} (${userId}) - ${socket.id}`);

    // Check for reconnection to existing room
    const channel = playerChannel(userId);
    socket.join(channel);
    const wasDisconnected = roomManager.getRoomForPlayer(userId)?.getPlayer(userId)?.isConnected === false;
    const existingRoom = roomManager.handlePlayerReconnect(userId);
    if (existingRoom) {
      socket.join(existingRoom.code);
      console.log(`[reconnect] ${userName} rejoined room ${existingRoom.code}`);

      // Send current state
      const gameState = existingRoom.getGameStateForPlayer(userId);
      if (gameState) {
        socket.emit('game_state_updated', gameState);
      }
      if (wasDisconnected) {
        io.to(existingRoom.code).emit('player_reconnected', { playerId: userId });
        io.to(existingRoom.code).emit('room_updated', existingRoom.getState());
      } else {
        socket.emit('room_updated', existingRoom.getState());
      }
    }

    // Register event handlers
    socket.on('player_record', (data, reply) => {
      if (typeof reply !== 'function') return;
      if (!gameActionLimiter.consume(socket.id)) return reply({ error: 'Wait a moment and retry.' });
      try {
        const record = data?.claim === true ? records.claim(userId) : records.read(userId);
        if (data?.claim === true) socket.to(channel).emit('wallet_changed');
        reply({ record, leaders: records.leaderboard(userId) });
      } catch {
        reply({ error: 'Your record is unavailable. Try reconnecting.' });
      }
    });
    queue.register(socket);
    registerRoomHandlers(io, socket, roomManager);
    registerGameHandlers(io, socket, roomManager);
    registerChatHandlers(io, socket, roomManager);

    // Disconnect handling
    socket.on('disconnect', (reason) => {
      console.log(`[disconnect] ${userName} (${userId}) - reason: ${reason}`);

      // Cleanup rate limiters
      gameActionLimiter.remove(socket.id);
      chatLimiter.remove(socket.id);
      joinLimiter.remove(socket.id);

      // Socket.IO has already removed this socket from the adapter.
      if (io.sockets.adapter.rooms.has(channel)) return;
      roomManager.handlePlayerDisconnect(userId);

      // Notify room of temporary disconnect
      const room = roomManager.getRoomForPlayer(userId);
      if (room) {
        io.to(room.code).emit('player_disconnected', { playerId: userId });
        io.to(room.code).emit('room_updated', room.getState());
      }
    });
  });

  function close() {
    queue.destroy();
    roomManager.destroy();
    io.close();
    records.close();
  }

  return { server, close };
}
