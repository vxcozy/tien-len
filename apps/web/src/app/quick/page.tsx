'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { PlayerRecord } from '@tienlen/shared';
import { SeasonPanel, type Leader } from './season-panel';
import { RecordPanel } from './record-panel';
import { Avatar } from '@/components/game/avatar';
import { Harbor } from '@/components/harbor';
import { GameScreen } from '@/components/game/game-screen';
import { useMultiplayerStore } from '@/stores/multiplayer-store';
import { unlockSound } from '@/lib/sounds';
import '../lobby/lobby.css';
import './quick.css';

export default function QuickMatch() {
  const router = useRouter();
  const store = useMultiplayerStore();
  const { gameState, roomState, waiting, error, isConnected, enterRoomPage } = store;
  const [pending, setPending] = useState(false);
  const [alias, setAlias] = useState<string>();
  const [record, setRecord] = useState<PlayerRecord>();
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const { socket } = store;
  useEffect(() => {
    if (!socket || !isConnected || gameState) return;
    let live = true;
    socket.timeout(8000).emitWithAck('player_record', {}).then(reply => {
      if (live) {
        setRecord(reply.record);
        setLeaders(reply.leaders ?? []);
      }
    }).catch(() => { if (live) setRecord(undefined); });
    return () => { live = false; };
  }, [socket, isConnected, gameState]);
  const nickname = alias ?? gameState?.players.find(p => p.id === gameState.myPlayerId)?.name ?? record?.nickname ?? '';
  useEffect(() => enterRoomPage(), [enterRoomPage]);

  async function search(cancel = false) {
    if (pending) return;
    setPending(true);
    void unlockSound();
    try {
      if (cancel) await store.cancelMatch();
      else await store.findMatch(nickname.trim());
    } finally {
      setPending(false);
    }
  }

  if (roomState?.publicMatch && gameState) {
    return <GameScreen state={gameState} actions={store} room={roomState} code={roomState.code}
      connected={isConnected && !pending} error={error} onReplay={() => void search()}
      onExit={() => { store.leaveRoom(); router.replace('/lobby'); }} />;
  }

  return (
    <main className="home-screen lobby">
      <Harbor showBoats />
      <div className="harbor-sheet lobby-entry quick">
        <header className="menu-heading">
          <button type="button" aria-label="Back to multiplayer" onClick={() => router.replace('/lobby')}>‹</button>
          <h1>Quick Match</h1>
        </header>
        {roomState ? (
          <Link href={'/lobby/' + roomState.code}>Return to your table ›</Link>
        ) : waiting ? (
          <>
            <div className="quick-seats" aria-hidden="true">
              {['You', 'Minh', 'Linh', 'Hoa'].map((name, i) => (
                <span key={name}>{i < waiting ? <Avatar name={name} size="sm" /> : '·'}</span>
              ))}
            </div>
            <div role="status">
              <h2>{waiting} of 4 seats filled</h2>
              <p>{waiting === 1 ? 'Looking for another player…' : 'Dealing in a few seconds…'}</p>
            </div>
            <button type="button" className="btn-utility" disabled={pending} onClick={() => void search(true)}>
              {pending ? 'Updating…' : 'Cancel search'}
            </button>
          </>
        ) : (
          <>
            {record && <SeasonPanel season={record.season} leaders={leaders} />}
            <p>Ranked · 2–4 people · 15s turns<br />Your nickname appears on the leaderboard.</p>
            <form onSubmit={event => { event.preventDefault(); void search(); }}>
              <label htmlFor="alias">Public nickname <small>(optional)</small></label>
              <input id="alias" autoComplete="nickname" maxLength={20} value={nickname}
                spellCheck={false} onChange={event => setAlias(event.target.value)} placeholder="Player" />
              <button type="submit" className="btn-primary" disabled={!isConnected || pending}>
                {pending ? 'Joining…' : !isConnected ? 'Connecting…' : 'Find players'}
              </button>
            </form>
            {record && <RecordPanel record={record} />}
          </>
        )}
        {error && <p role="alert">⚠ {error}</p>}
        {!store.socket && error && <button className="btn-utility" onClick={() => void store.connect()}>Reconnect</button>}
      </div>
    </main>
  );
}
