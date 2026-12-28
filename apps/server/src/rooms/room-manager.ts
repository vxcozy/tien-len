import type { Stake } from '@tienlen/shared';
import { Room } from './room.js';
import { generateRoomCode } from './code-generator.js';

const MAX_ROOMS = 100;
const ROOM_IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

type RemovalReason = 'leave' | 'kick' | 'timeout' | 'expired';
type OnRemoval = (room: Room, playerId: string, reason: RemovalReason, wasPlaying: boolean) => void;

export class RoomManager {
  private rooms: Map<string, Room> = new Map();
  private playerRoomMap: Map<string, string> = new Map(); // playerId -> roomCode
  private cleanupInterval: NodeJS.Timeout;

  constructor(
    private readonly onRemoval?: OnRemoval,
    private readonly onAutoMove?: (room: Room) => void,
    private readonly onPublicFinish?: ConstructorParameters<typeof Room>[4],
    private readonly reserve?: (match: string, ids: string[], stake: Stake) => void,
  ) {
    // Cleanup stale rooms every 5 minutes
    this.cleanupInterval = setInterval(() => this.cleanupStaleRooms(), 5 * 60 * 1000);
  }

  private makeRoom(hostId: string, hostName: string): Room {
    if (this.rooms.size >= MAX_ROOMS) {
      throw new Error('Maximum room limit reached');
    }

    let code: string;
    let attempts = 0;
    do {
      code = generateRoomCode();
      attempts++;
      if (attempts > 100) throw new Error('Failed to generate unique room code');
    } while (this.rooms.has(code));

    return new Room(code, hostId, hostName, this.onAutoMove, this.onPublicFinish);
  }

  createRoom(hostId: string, hostName: string): Room {
    const room = this.makeRoom(hostId, hostName);
    const code = room.code;
    this.removePlayerFromCurrentRoom(hostId);
    this.rooms.set(code, room);
    this.playerRoomMap.set(hostId, code);

    return room;
  }

  startPublicTable(players: { id: string; name: string }[], stake: Stake = 0): Room {
    if (players.length < 2 || players.length > 4 || new Set(players.map(p => p.id)).size !== players.length ||
      players.some(p => this.getRoomForPlayer(p.id))) throw new Error('Invalid public table');
    const [first, ...others] = players;
    const room = this.makeRoom(first.id, first.name);
    room.updateSettings({ stake, maxPlayers: 4, turnTimeoutSeconds: 15, instantWins: {
      dragon: false, fourTwos: false, sixPairs: false, fiveConsecutivePairs: false,
      threeConsecutiveTriples: false, twoPlusBombs: false,
    } });
    for (const { id, name } of others) {
      room.addPlayer(id, name);
      room.setReady(id, true);
    }
    room.startGame(true);
    try {
      if (stake) {
        if (!this.reserve) throw new Error('No wallet service');
        this.reserve(room.getGameStateForPlayer(first.id)!.matchId!, room.getPlayerIds(), stake);
      }
    } catch (error) {
      room.destroy();
      throw error;
    }
    this.rooms.set(room.code, room);
    for (const player of players) this.playerRoomMap.set(player.id, room.code);
    return room;
  }

  joinRoom(code: string, playerId: string, playerName: string): Room {
    const room = this.rooms.get(code.toUpperCase());
    if (!room) throw new Error('Room not found');

    if (room.hasPlayer(playerId)) return room;
    if (room.publicMatch) throw new Error('Use Quick Match to find a public table');

    // A rejected join must leave the player's current seat intact.
    room.addPlayer(playerId, playerName);
    this.removePlayerFromCurrentRoom(playerId);
    this.playerRoomMap.set(playerId, room.code);

    return room;
  }

  getRoom(code: string): Room | undefined {
    return this.rooms.get(code.toUpperCase());
  }

  getRoomForPlayer(playerId: string): Room | undefined {
    const code = this.playerRoomMap.get(playerId);
    if (!code) return undefined;
    const room = this.rooms.get(code);
    return room?.hasPlayer(playerId) ? room : undefined;
  }

  kickPlayer(hostId: string, playerId: string): void {
    const room = this.getRoomForPlayer(hostId);
    if (!room || room.hostId !== hostId) throw new Error('Only the host can kick players');
    if (hostId === playerId) throw new Error('Cannot kick the host');
    if (!room.hasPlayer(playerId)) throw new Error('Player not found');
    if (room.isGameInProgress() || room.isGameOver()) throw new Error('Players can only be kicked in the lobby');
    this.removePlayerFromCurrentRoom(playerId, 'kick');
  }

  removePlayerFromCurrentRoom(playerId: string, reason: RemovalReason = 'leave'): void {
    const room = this.getRoomForPlayer(playerId);
    if (!room) return;

    const wasPlaying = room.isGameInProgress();
    room.removePlayer(playerId);
    this.playerRoomMap.delete(playerId);
    if (room.isEmpty()) {
      room.destroy();
      this.rooms.delete(room.code);
    }
    this.onRemoval?.(room, playerId, reason, wasPlaying);
  }

  handlePlayerDisconnect(playerId: string): void {
    const room = this.getRoomForPlayer(playerId);
    if (!room) return;

    if (room.isGameInProgress() || room.isGameOver() || room.getSettings().tableForTwo) {
      // Preserve the seat during a rematch or a trip to the phone's share sheet.
      room.markDisconnected(playerId, () => {
        this.removePlayerFromCurrentRoom(playerId, 'timeout');
      });
    } else {
      // Immediate removal in lobby
      this.removePlayerFromCurrentRoom(playerId);
    }
  }

  handlePlayerReconnect(playerId: string): Room | undefined {
    const room = this.getRoomForPlayer(playerId);
    if (!room) return undefined;

    room.markReconnected(playerId);
    return room;
  }

  getRoomCount(): number {
    return this.rooms.size;
  }

  private cleanupStaleRooms(): void {
    const now = Date.now();
    for (const room of this.rooms.values()) {
      if (!room.isGameInProgress() && now - room.createdAt > ROOM_IDLE_TIMEOUT_MS) {
        for (const id of room.getPlayerIds()) {
          this.removePlayerFromCurrentRoom(id, 'expired');
        }
      }
    }
  }

  destroy(): void {
    clearInterval(this.cleanupInterval);
    for (const room of this.rooms.values()) {
      room.destroy();
    }
    this.rooms.clear();
    this.playerRoomMap.clear();
  }
}
