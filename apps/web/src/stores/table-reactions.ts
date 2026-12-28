import { REACTIONS, REACTION_COOLDOWN_MS, type TableReaction } from '@tienlen/shared';
import type { Socket } from 'socket.io-client';

type Kind = TableReaction['kind'];
export type ReactionFeedback = {
  sticker: { name: string; kind: Kind; sequence: number } | null;
  seconds: number;
};

export function listenForReactions(
  socket: Socket,
  matchId: string,
  me: string,
  nameFor: (id: string) => string | undefined,
  update: (feedback: ReactionFeedback) => void,
  page: EventTarget & { readonly hidden: boolean } = document,
) {
  let sticker: ReactionFeedback['sticker'] = null;
  let sequence = 0;
  let expires = 0;
  let ready = 0;
  let muted = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function refresh() {
    clearTimeout(timer);
    const now = Date.now();
    if (now >= expires || page.hidden) sticker = null;
    const seconds = Math.max(0, Math.ceil((ready - now) / 1000));
    update({ sticker, seconds });
    const nextTick = seconds ? ready - (seconds - 1) * 1000 : Infinity;
    const next = Math.min(nextTick, sticker ? expires : Infinity);
    if (!page.hidden && Number.isFinite(next)) timer = setTimeout(refresh, next - now);
  }

  function receive(event: TableReaction) {
    if (event?.matchId !== matchId || typeof event.playerId !== 'string' || !REACTIONS.includes(event.kind)) return;
    const name = event.playerId === me ? 'You' : nameFor(event.playerId);
    if (name === undefined) return;
    if (event.playerId === me) ready = Date.now() + REACTION_COOLDOWN_MS;
    if (!muted && !page.hidden) {
      sticker = { name, kind: event.kind, sequence: ++sequence };
      expires = Date.now() + 2200;
    }
    refresh();
  }

  function clear() {
    sticker = null;
    refresh();
  }

  socket.on('table_reaction', receive);
  socket.on('disconnect', clear);
  page.addEventListener('visibilitychange', refresh);
  return {
    send(kind: Kind) {
      if (muted || !socket.connected || page.hidden || Date.now() < ready || !REACTIONS.includes(kind)) return;
      // Block a second tap immediately, but only show a sticker on a server echo.
      ready = Date.now() + REACTION_COOLDOWN_MS;
      refresh();
      socket.volatile.emit('send_reaction', { matchId, kind });
    },
    setMuted(value: boolean) {
      muted = value;
      if (muted) clear();
    },
    dispose() {
      clearTimeout(timer);
      socket.off('table_reaction', receive);
      socket.off('disconnect', clear);
      page.removeEventListener('visibilitychange', refresh);
    },
  };
}
