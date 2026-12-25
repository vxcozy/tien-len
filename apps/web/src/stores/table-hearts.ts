import { HEART_COOLDOWN_MS, HEART_REPLY_MS, type TableHeart } from '@tienlen/shared';
import type { Socket } from 'socket.io-client';

type Cue = 'sent' | 'received' | 'paired' | 'failed';
export type HeartFeedback = { cue: Cue | null; cooling: boolean };

export function listenForHearts(
  socket: Socket,
  seat: { matchId: string; me: string; partnerId: string },
  update: (feedback: HeartFeedback) => void,
  chime: () => void,
  page: EventTarget & { readonly hidden: boolean } = document,
) {
  let cue: Cue | null = null;
  let expiresAt = 0;
  let cooldownUntil = 0;
  let unseen = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: symbol | undefined;

  // Background tabs can throttle timers. Always use the original deadlines.
  function refresh() {
    clearTimeout(timer);
    const now = Date.now();
    if (now >= expiresAt) cue = null;
    if (cue && unseen && !page.hidden) {
      unseen = false;
      if (cue === 'received' || cue === 'paired') chime();
    }
    const cooling = cooldownUntil > now;
    update({ cue: unseen ? null : cue, cooling: !!pending || cooling });
    const next = Math.min(cue ? expiresAt : Infinity, cooling ? cooldownUntil : Infinity);
    if (Number.isFinite(next)) timer = setTimeout(refresh, next - now);
  }

  function receive(heart: TableHeart) {
    if (heart.matchId !== seat.matchId) return;
    const mine = heart.playerId === seat.me;
    if (!mine && heart.playerId !== seat.partnerId) return;
    const now = Date.now();
    if (mine || heart.paired) {
      // A broadcast confirms delivery even if the separate ack times out.
      pending = undefined;
      if (mine || cooldownUntil <= now) cooldownUntil = now + HEART_COOLDOWN_MS;
    }
    cue = heart.paired ? 'paired' : mine ? 'sent' : 'received';
    expiresAt = now + (cue === 'received' ? HEART_REPLY_MS : 2200);
    unseen = true;
    refresh();
  }

  function clearExchange() {
    pending = undefined;
    cue = null;
    refresh();
  }

  async function send() {
    if (!socket.connected || pending || Date.now() < cooldownUntil) return;
    const request = Symbol();
    pending = request;
    refresh();
    let accepted = false;
    try {
      const reply = await socket.volatile.timeout(2500).emitWithAck('send_heart', { matchId: seat.matchId });
      accepted = !!reply?.success;
    } catch {
      // Don't retry transient reactions after a timeout.
    }
    if (pending !== request) return;
    pending = undefined;
    if (accepted) {
      cooldownUntil = Date.now() + HEART_COOLDOWN_MS;
    } else if (cue !== 'received') {
      cue = 'failed';
      expiresAt = Date.now() + 2200;
      unseen = true;
    }
    refresh();
  }

  socket.on('table_heart', receive);
  socket.on('player_disconnected', clearExchange);
  socket.on('disconnect', clearExchange);
  page.addEventListener('visibilitychange', refresh);
  return {
    send,
    dispose() {
      pending = undefined;
      clearTimeout(timer);
      socket.off('table_heart', receive);
      socket.off('player_disconnected', clearExchange);
      socket.off('disconnect', clearExchange);
      page.removeEventListener('visibilitychange', refresh);
    },
  };
}
