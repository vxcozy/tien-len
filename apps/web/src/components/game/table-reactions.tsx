'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { REACTIONS, REACTION_COOLDOWN_MS, type TableReaction } from '@tienlen/shared';
import { useMultiplayerStore } from '../../stores/multiplayer-store';

type Kind = TableReaction['kind'];
const labels = { laugh: 'Laugh', tease: 'Tease', clap: 'Clap' };

// The same little pig is the picker trigger and the three illustrated stickers.
function Pig({ kind }: { kind?: Kind }) {
  return (
    <svg viewBox="0 0 52 48" width="38" height="36" aria-hidden="true">
      <g stroke="#752941" strokeWidth="2" strokeLinejoin="round">
        <path d="M8 21Q1 8 7 5T22 13M44 21Q51 8 45 5T30 13" fill="#ff8aa4" />
        <path fill="#ffbcc1" d="M26 7C9 7 5 20 5 28C5 48 47 48 47 28C47 20 43 7 26 7Z" />
        <path d="M9 28h5m24 0h5" stroke="#f67589" strokeWidth="4" strokeLinecap="round" />
        <g fill="none" strokeWidth="2.8" strokeLinecap="round">
          {kind === 'laugh' ? <path d="m13 16 7 3-7 3m26-6-7 3 7 3" /> :
            <path d={kind === 'tease' ? 'M16 17v4m15-1q4-5 8 0' : 'M16 17v4m20-4v4'} />}
          <path d="M20 33q6 6 12 0" />
        </g>
        {kind === 'laugh' && <path fill="#9e2846" d="M18 32q8 3 16 0-8 17-16 0Z" />}
        {kind === 'tease' && <path fill="#ff456e" d="M24 36q4 0 8-3 2 11-8 7Z" />}
        <ellipse cx="26" cy="27" rx="9" ry="5" fill="#ff91a7" />
        <path d="M23 26v2m6-2v2" strokeWidth="3" strokeLinecap="round" />
        {kind === 'clap' && <>
          <path fill="#ffa5ad" d="M12 44q-1-14 9-11l6 6q4 6-15 5Zm28 0q1-14-9-11l-6 6q-4 6 15 5Z" />
          <path d="M26 4V0m-5 6-4-5m14 5 4-5" stroke="#ffdf73" strokeWidth="3" />
        </>}
      </g>
    </svg>
  );
}

export function TableReactions({ matchId, me, partner }: {
  matchId: string; me: string; partner: { id: string; name: string };
}) {
  const socket = useMultiplayerStore(s => s.socket);
  const online = useMultiplayerStore(s => s.roomState?.players.every(p => p.isConnected));
  const [reaction, setReaction] = useState<TableReaction | null>(null);
  const [cooling, setCooling] = useState(false);
  const picker = useRef<HTMLDivElement>(null);
  const menu = useId();

  useEffect(() => {
    if (!socket) return;
    let clear: ReturnType<typeof setTimeout>;
    let cooldown: ReturnType<typeof setTimeout>;
    function receive(event: TableReaction) {
      if (event.matchId !== matchId || !REACTIONS.includes(event.kind)) return;
      if (event.playerId !== me && event.playerId !== partner.id) return;
      if (event.playerId === me) {
        setCooling(true);
        clearTimeout(cooldown);
        cooldown = setTimeout(() => setCooling(false), REACTION_COOLDOWN_MS);
      }
      if (document.hidden) return;
      setReaction(event);
      clearTimeout(clear);
      clear = setTimeout(() => setReaction(null), 2100);
    }
    socket.on('table_reaction', receive);
    return () => {
      clearTimeout(clear);
      clearTimeout(cooldown);
      socket.off('table_reaction', receive);
    };
  }, [socket, me, partner.id, matchId]);

  return (
    <div className="date-reactions">
      <button className="reaction-trigger" type="button" popoverTarget={menu} aria-label="Send a reaction"
        disabled={!online || cooling}>
        <span key={reaction && reaction.playerId + reaction.kind} data-kind={reaction?.kind}>
          <Pig kind={reaction?.kind} />
        </span>
      </button>
      <div ref={picker} popover="auto" id={menu} role="group" aria-label="Reactions">
        {REACTIONS.map(kind => (
          <button type="button" key={kind} disabled={!online || cooling}
            onClick={() => {
              if (socket?.connected) socket.volatile.emit('send_reaction', { matchId, kind });
              picker.current?.hidePopover();
            }}>
            <Pig kind={kind} />{labels[kind]}
          </button>
        ))}
      </div>
      <span role="status" className="date-reaction-label">
        {reaction && <span key={reaction.playerId + reaction.kind}>
          <bdi>{reaction.playerId === me ? 'You' : partner.name}</bdi> · {labels[reaction.kind]}
        </span>}
      </span>
    </div>
  );
}
