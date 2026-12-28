import type { Socket } from 'socket.io';
import { stakes, type Stake } from '@tienlen/shared';
import type { Room } from './room.js';
import type { RoomManager } from './room-manager.js';
import { sanitizeName } from '../utils/sanitize.js';
import { joinLimiter } from '../socket/rate-limiter.js';
import type { PlayerRecords } from '../player-records.js';

type Entry = { id: string; name: string; socket: Socket; stake: Stake };
const fillTime = 8000;

// A ticket belongs to one tab. No room or hand exists until enough live
// players are ready. Assignment is synchronous on this game server.
export class Matchmaker {
  private tickets = new Map<string, Entry>();
  private timers = new Map<Stake, NodeJS.Timeout>();

  constructor(private rooms: RoomManager, private publish: (room: Room) => void,
    private records?: PlayerRecords) {}

  register(socket: Socket) {
    const id = socket.data.userId as string;
    const cancel = (previousSocketId?: string) => {
      const ticket = this.tickets.get(id);
      if (!ticket || (ticket.socket !== socket && ticket.socket.id !== previousSocketId)) return;
      this.tickets.delete(id);
      this.update(ticket.stake);
    };
    socket.on('disconnect', () => cancel());
    socket.on('quick_cancel', (data, reply) => {
      if (typeof reply !== 'function') return;
      // A reconnect can beat the old transport's disconnect notification.
      // Only release this guest's ticket on the exact previous connection.
      cancel(data?.previousSocketId);
      reply({ success: true });
    });
    socket.on('quick_join', (data, reply) => {
      if (typeof reply !== 'function') return;
      if (!joinLimiter.consume(socket.id)) return reply({ error: 'Wait a moment and try again.' });
      const room = this.rooms.getRoomForPlayer(id);
      if (room && !(room.publicMatch && room.isGameOver())) return reply({ error: 'Leave your current room first.' });
      if (this.tickets.has(id)) return reply({ error: 'Already looking for a table in another tab.' });
      if (typeof data?.name !== 'string' || data.name.length > 20) return reply({ error: 'Check your nickname.' });
      const stake: Stake = data.stake ?? 0;
      if (!stakes.includes(stake)) return reply({ error: 'Choose an available table.' });
      try {
        if (stake && (!this.records || this.records.read(id).gold < stake)) {
          return reply({ error: 'Not enough gold. Choose a lower entry or play ranked for free.' });
        }
      } catch {
        return reply({ error: 'Balance unavailable. Try again shortly.' });
      }
      const name = sanitizeName(data.name.trim() || 'Player ' + id.slice(-4));
      if (room) this.rooms.removePlayerFromCurrentRoom(id);
      this.tickets.set(id, { socket, id, name, stake });
      reply({ success: true });
      this.update(stake);
    });
  }

  private update(stake: Stake, expired = false) {
    const entries: Entry[] = [];
    for (const ticket of this.tickets.values()) {
      if (!ticket.socket.connected || this.rooms.getRoomForPlayer(ticket.id)) this.tickets.delete(ticket.id);
      else if (ticket.stake === stake) entries.push(ticket);
    }
    if (entries.length < 2 || entries.length === 4 || expired) {
      clearTimeout(this.timers.get(stake));
      this.timers.delete(stake);
    }
    if (entries.length === 4 || (expired && entries.length >= 2)) {
      for (const { id } of entries) this.tickets.delete(id);
      try {
        this.publish(this.rooms.startPublicTable(entries, stake));
      } catch {
        for (const { socket } of entries) socket.emit('quick_failed', 'No table available. Try again shortly.');
      }
      return;
    }
    if (entries.length >= 2 && !this.timers.has(stake)) {
      this.timers.set(stake, setTimeout(() => this.update(stake, true), fillTime));
    }
    for (const { socket } of entries) socket.emit('quick_waiting', entries.length);
  }

  destroy() {
    for (const timer of this.timers.values()) clearTimeout(timer);
    this.timers.clear();
    this.tickets.clear();
  }
}
