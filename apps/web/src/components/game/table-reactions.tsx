'use client';

import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { REACTIONS, type PlayerState } from '@tienlen/shared';
import { useMultiplayerStore } from '../../stores/multiplayer-store';
import { locker, useStyleLocker } from '../../stores/style-locker';
import { listenForReactions, type ReactionFeedback } from '../../stores/table-reactions';
import { reactionLabels, Sticker } from './reaction-art';

type Props = {
  matchId: string;
  me: string;
  partner?: PlayerState;
  players?: PlayerState[];
};

export function TableReactions({ matchId, me, partner, players }: Props) {
  const socket = useMultiplayerStore(s => s.socket);
  const online = useMultiplayerStore(s => s.isConnected && s.roomState?.players.some(
    p => p.isConnected && p.id !== me && (!partner || p.id === partner.id),
  ));
  const { pack, muted, saved } = useStyleLocker();
  const [{ sticker, seconds }, setFeedback] = useState<ReactionFeedback>({ sticker: null, seconds: 0 });
  const channel = useRef<ReturnType<typeof listenForReactions> | null>(null);
  const picker = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useId();

  // Fresh snapshots change player objects on every turn. Keep the same timers.
  const sender = useEffectEvent((id: string) => {
    if (partner?.id === id) return partner.name;
    return players?.find(p => p.id === id)?.name;
  });

  useEffect(() => {
    if (!socket) return;
    const reactions = listenForReactions(socket, matchId, me, id => sender(id), setFeedback);
    channel.current = reactions;
    return () => {
      channel.current = null;
      reactions.dispose();
    };
  }, [socket, me, matchId]);

  useEffect(() => {
    channel.current?.setMuted(muted);
  }, [muted, socket, me, matchId]);

  function close() {
    picker.current?.hidePopover();
    trigger.current?.focus({ preventScroll: true });
  }

  const active = muted ? null : sticker;
  const status = muted ? 'Reactions muted' : !online ? 'Waiting for another player'
    : seconds ? `Ready in ${seconds}s` : pack.name;
  return (
    <div className="table-reactions" data-pair={!!partner}>
      <button ref={trigger} type="button" className="sticker-trigger" popoverTarget={menu}
        aria-label={muted ? 'Reactions muted' : 'Send a reaction'}>
        <span key={active?.sequence} data-kind={active?.kind}>
          <Sticker kind={active?.kind ?? (pack.goal ? pack.stickers[0] : undefined)} />
        </span>
        {muted ? <span className="sticker-slash" aria-hidden="true" /> :
          seconds > 0 && <span className="sticker-count" aria-hidden="true">{seconds}</span>}
      </button>
      <div ref={picker} popover="auto" id={menu} role="group" aria-label="Reactions"
        className="sticker-picker">
        <div className="sticker-heading">
          <div><strong>Reactions</strong><span role="status">{status}</span></div>
          <button type="button" onClick={close} aria-label="Close reactions">
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        {[...REACTIONS.slice(0, 3), ...pack.stickers].map(kind => (
          <button type="button" key={kind} disabled={!online || muted || seconds > 0}
            onClick={() => {
              channel.current?.send(kind);
              close();
            }}>
            <Sticker kind={kind} />{reactionLabels[kind]}
          </button>
        ))}
        <button type="button" className="sticker-mute" role="switch" aria-label="Mute reactions"
          aria-checked={muted} onClick={() => locker.mute(!muted)}>
          Mute reactions <span>{muted ? 'On' : 'Off'}</span>
        </button>
        {!saved && <p>Mute settings apply to this tab only.</p>}
      </div>
      <span role="status" aria-atomic="true" className="sticker-caption">
        {active && <span key={active.sequence}>
          <bdi title={active.name}>{active.name}</bdi> {reactionLabels[active.kind]}
        </span>}
      </span>
    </div>
  );
}
