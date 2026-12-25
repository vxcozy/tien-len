'use client';

import { useEffect, useState } from 'react';
import { HEART_COOLDOWN_MS, HEART_REPLY_MS, type TableHeart } from '@tienlen/shared';
import { useMultiplayerStore } from '../../stores/multiplayer-store';
import { playSound } from '../../lib/sounds';
import { Fireworks } from '../gift/fireworks';

type Cue = 'sent' | 'received' | 'paired' | 'failed';

interface HeartProps {
  matchId: string;
  me: string;
  partner: { id: string; name: string };
}

function Heart() {
  return (
    <svg aria-hidden="true" width="32" height="32" viewBox="0 0 40 40">
      <path d="M20 36C15 32 3 24 3 14A9.5 9.5 0 0 1 20 8a9.5 9.5 0 0 1 17 6c0 10-12 18-17 22Z"
        fill="#cc2459" stroke="#ffe297" strokeWidth="2" strokeLinejoin="round" />
      <path d="M20 31Q5 20 5 14C5 6 14 2 20 11C25 4 33 5 34 13Q34 20 20 31Z" fill="#ff617f" />
      <path d="M9 14q0-4 4-4" stroke="#fff2de" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="m28 12 1.5 5L34 19l-4.5 1.5L28 26l-1.5-5.5L22 19l4.5-2Z" fill="#fff9bd" />
    </svg>
  );
}

export function TableHearts({ matchId, me, partner }: HeartProps) {
  const socket = useMultiplayerStore(s => s.socket);
  const online = useMultiplayerStore(s => s.roomState?.players.every(p => p.isConnected));
  const [cue, setCue] = useState<Cue | null>(null);
  const [cooling, setCooling] = useState(false);

  useEffect(() => {
    if (!socket || !online) return;
    function receive(heart: TableHeart) {
      if (heart.matchId !== matchId || (heart.playerId !== me && heart.playerId !== partner.id)) return;
      const mine = heart.playerId === me;
      if (mine) setCooling(true);
      if (document.hidden) return;
      setCue(heart.paired ? 'paired' : mine ? 'sent' : 'received');
      if (!mine || heart.paired) playSound('moon-glass');
    }
    socket.on('table_heart', receive);
    return () => { socket.off('table_heart', receive); };
  }, [matchId, me, partner.id, socket, online]);

  useEffect(() => {
    if (!cooling) return;
    const timer = window.setTimeout(() => setCooling(false), HEART_COOLDOWN_MS);
    return () => window.clearTimeout(timer);
  }, [cooling]);

  useEffect(() => {
    if (!cue) return;
    const timer = window.setTimeout(() => setCue(null), cue === 'received' ? HEART_REPLY_MS : 2200);
    return () => window.clearTimeout(timer);
  }, [cue]);

  async function send() {
    if (!socket?.connected || !online || cooling) return;
    setCooling(true);
    try {
      const reply = await socket.volatile.timeout(2500).emitWithAck('send_heart', { matchId });
      if (reply?.success) return;
    } catch {
      // A missed reaction should never interrupt play or queue a retry.
    }
    setCue('failed');
    setCooling(false);
  }

  const message = {
    sent: 'Heart sent',
    received: `A heart from ${partner.name}`,
    paired: 'Two hearts!',
    failed: 'Heart unavailable',
  };
  return (
    <div className="table-hearts">
      <button type="button" aria-label={`Send a heart to ${partner.name}`}
        disabled={!socket || !online} aria-disabled={cooling || !socket || !online}
        data-reply={cue === 'received' && !cooling} onClick={send}>
        <Heart />
      </button>
      <span role="status" className="heart-message">{cue && message[cue]}</span>
      {(cue === 'sent' || cue === 'received') && (
        <span key={cue} className={`heart-flight ${cue}`} aria-hidden="true"><Heart /></span>
      )}
      {cue === 'paired' && <Fireworks />}
    </div>
  );
}
