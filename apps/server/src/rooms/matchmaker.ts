import type { Socket } from 'socket.io';
import type { Room } from './room.js';
import type { RoomManager } from './room-manager.js';
import { sanitizeName } from '../utils/sanitize.js';
import { joinLimiter } from '../socket/rate-limiter.js';

type Entry = { id: string; name: string; socket: Socket };
const fillTime = 8000;

// A ticket belongs to one tab. No room or hand exists until enough live
// players are ready. Assignment is synchronous on this game server.
export class Matchmaker {
  private tickets = new Map<string, Entry>();
  private timer?: NodeJS.Timeout;

  constructor(private rooms: RoomManager, private publish: (room: Room) => void) {}

  register(socket: Socket) {
    const id = socket.data.userId as string;
    const cancel = () => {
      if (this.tickets.get(id)?.socket !== socket) return;
      this.tickets.delete(id);
      this.update();
    };
    socket.on('disconnect', cancel);
    socket.on('quick_cancel', (_, reply) => {
      if (typeof reply !== 'function') return;
      cancel();
      reply({ success: true });
    });
    socket.on('quick_join', (data, reply) => {
      if (typeof reply !== 'function') return;
      if (!joinLimiter.consume(socket.id)) return reply({ error: 'Wait a moment and try again.' });
      const room = this.rooms.getRoomForPlayer(id);
      if (room && !(room.publicMatch && room.isGameOver())) return reply({ error: 'Leave your current room first.' });
      if (this.tickets.has(id)) return reply({ error: 'Already looking for a table in another tab.' });
      if (typeof data?.name !== 'string' || data.name.length > 20) return reply({ error: 'Check your nickname.' });
      const name = sanitizeName(data.name.trim() || 'Player ' + id.slice(-4));
      if (room) this.rooms.removePlayerFromCurrentRoom(id);
      this.tickets.set(id, { socket, id, name });
      reply({ success: true });
      this.update();
    });
  }

  private update(): void {
    for (const { socket, id } of this.tickets.values()) {
      if (!socket.connected || this.rooms.getRoomForPlayer(id)) this.tickets.delete(id);
    }
    if (this.tickets.size === 4) return this.deal();
    if (this.tickets.size < 2) {
      clearTimeout(this.timer);
      this.timer = undefined;
    } else {
      this.timer ??= setTimeout(() => this.deal(), fillTime);
    }
    for (const { socket } of this.tickets.values()) socket.emit('quick_waiting', this.tickets.size);
  }

  private deal(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    const entries = [...this.tickets.values()].filter(t => t.socket.connected && !this.rooms.getRoomForPlayer(t.id));
    if (entries.length < 2) return this.update();
    this.tickets.clear();
    try {
      this.publish(this.rooms.startPublicTable(entries));
    } catch {
      for (const { socket } of entries) socket.emit('quick_failed', 'No table available. Try again shortly.');
    }
  }

  destroy() {
    clearTimeout(this.timer);
    this.tickets.clear();
  }
}
