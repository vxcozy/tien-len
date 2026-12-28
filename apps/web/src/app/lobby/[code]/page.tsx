'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMultiplayerStore } from '@/stores/multiplayer-store';
import { Harbor } from '@/components/harbor';
import '../lobby.css';
import { GameScreen } from '@/components/game/game-screen';
import { Avatar } from '@/components/game/avatar';
import { TableInvite } from '@/components/gift/table-invite';
import { useCollection } from '@/stores/collection-store';
import { unlockSound } from '@/lib/sounds';

export default function WaitingRoomPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const router = useRouter();
  const store = useMultiplayerStore();
  const { profile } = useCollection();
  const { roomState, gameState, userId, isConnected, error, enterRoomPage } = store;
  const [copyStatus, setCopyStatus] = useState<'idle' | 'busy' | 'copied' | 'manual'>('idle');
  const [pending, setPending] = useState(false);
  useEffect(() => {
    if (copyStatus !== 'copied') return;
    const timer = setTimeout(() => setCopyStatus('idle'), 1600);
    return () => clearTimeout(timer);
  }, [copyStatus]);
  useEffect(() => enterRoomPage(code), [code, enterRoomPage]);

  const room = roomState?.code === code.toUpperCase() ? roomState : null;
  const isHost = room?.hostId === userId;
  useEffect(() => {
    if (room?.publicMatch) router.replace('/quick');
  }, [room?.publicMatch, router]);

  function handleLeave() {
    if (!roomState || room) store.leaveRoom();
    router.push('/lobby');
  }

  async function copyCode() {
    if (copyStatus === 'busy') return;
    setCopyStatus('busy');
    try {
      await navigator.clipboard.writeText(code.toUpperCase());
      setCopyStatus('copied');
    } catch {
      setCopyStatus('manual');
    }
  }

  async function act() {
    if (pending || !room || !isConnected) return;
    setPending(true);
    void unlockSound();
    try {
      if (isHost) await store.startGame();
      else await store.toggleReady();
    } finally {
      setPending(false);
    }
  }

  if (room?.publicMatch) {
    return <p role="status" className="grid h-dvh place-items-center">Returning to Quick Match…</p>;
  }

  if (room && gameState) {
    return (
      <GameScreen state={gameState} actions={store} code={room.code} room={room}
        connected={isConnected} error={error} onExit={handleLeave}
        onReplay={isHost || gameState.dateNight ? store.requestRematch : undefined} />
    );
  }

  const canStart = room && room.players.length >= 2 &&
    room.players.every(player => player.isConnected && (player.isHost || player.isReady));
  const ready = room?.players.find(player => player.id === userId)?.isReady;

  const together = room?.settings.tableForTwo;
  return (
    <main className={together ? 'together' : 'home-screen lobby'}>
      {!together && <Harbor showBoats />}
      <div className={together ? 'waiting-room' : 'waiting-room harbor-sheet'}>
        {room?.settings.tableForTwo ? (
          <TableInvite key={room.code} code={room.code} connected={isConnected}
            bestOf={room.settings.bestOf} full={room.players.length === 2} />
        ) : <div className="room-invite">
          <h1>Room code</h1>
          <span className="select-all">{code.toUpperCase()}</span>
          <div>
            <button type="button" onClick={copyCode} disabled={copyStatus === 'busy'} className="btn-utility">
              {copyStatus === 'copied' ? '✓ Copied' : copyStatus === 'busy' ? 'Copying…' : 'Copy'}
            </button>
          </div>
          <p role="status">{copyStatus === 'manual' ? 'Select the room code above to copy it.'
            : copyStatus === 'copied' ? 'Code copied' : 'Share this code to invite friends.'}</p>
        </div>}
        {room && (
          <section className="room-players" aria-label="Players">
            <h2 className="mb-1 font-bold">Players ({room.players.length}/{room.settings.maxPlayers})</h2>
            <ul className="divide-y divide-border">
              {room.players.map(player => (
                <li key={player.id} className="flex items-center gap-3 py-2">
                  <Avatar name={player.name} size="sm" portrait={player.id === userId ? profile.equipped.portrait : undefined} />
                  <span className="min-w-0 flex-1 truncate font-semibold">{player.name}{player.id === userId && ' (you)'}</span>
                  <span className={player.isHost || player.isReady ? 'text-gold' : 'text-text-muted'}>
                    {!player.isConnected ? 'Offline' : player.isHost ? 'Host' : player.isReady ? 'Ready' : 'Waiting'}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {error ? <p role="alert" className="text-center text-gold">{error}</p> :
          (!room || !isConnected) && <p role="status" className="text-center">Connecting…</p>}
        <footer>
          {room && isConnected && (
            <button type="button" onClick={act} disabled={pending || (isHost && !canStart)} className="btn-primary">
              {isHost ? pending ? 'Starting…' : 'Start Game'
                : pending ? 'Updating…' : ready ? 'Not Ready' : 'Ready Up'}
            </button>
          )}
          <button type="button" onClick={handleLeave}>Leave Room</button>
        </footer>
      </div>
    </main>
  );
}
