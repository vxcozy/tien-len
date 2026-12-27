'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMultiplayerStore } from '@/stores/multiplayer-store';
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
  const [copyStatus, setCopyStatus] = useState('');
  useEffect(() => enterRoomPage(code), [code, enterRoomPage]);

  const room = roomState?.code === code.toUpperCase() ? roomState : null;
  const isHost = room?.hostId === userId;

  function handleLeave() {
    if (!roomState || room) store.leaveRoom();
    router.push('/lobby');
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code.toUpperCase());
      setCopyStatus('Code copied');
    } catch {
      setCopyStatus('Select the room code above to copy it.');
    }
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

  return (
    <main className={room?.settings.tableForTwo ? 'together' : 'flex min-h-dvh flex-col items-center justify-center p-4'}>
      <div className="flex w-full max-w-md flex-col gap-5">
        {room?.settings.tableForTwo ? (
          <TableInvite key={room.code} code={room.code} connected={isConnected}
            bestOf={room.settings.bestOf} full={room.players.length === 2} />
        ) : <div className="text-center">
          <h1 className="font-brush text-xl font-bold">Room code</h1>
          <div className="flex items-center justify-center gap-3">
            <span className="select-all font-mono text-[clamp(1.75rem,10vw,3rem)] font-black tracking-[0.18em] text-gold">
              {code.toUpperCase()}
            </span>
            <button onClick={copyCode} className="btn-utility px-3">Copy</button>
          </div>
          <p role="status" className="mt-2 text-sm text-text-muted">{copyStatus || 'Share this code with friends to invite them.'}</p>
        </div>}
        {room && (
          <section className="rounded-3xl bg-background/70 px-4 py-3">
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
        {isHost ? (
          <button onClick={() => { unlockSound(); store.startGame(); }} disabled={!isConnected || !canStart} className="btn-primary py-3 text-xl">
            Start Game
          </button>
        ) : (
          <button onClick={() => { unlockSound(); store.toggleReady(); }} disabled={!isConnected || !room} className="btn-primary py-3 text-xl">
            {ready ? 'Not Ready' : 'Ready Up'}
          </button>
        )}
        <button onClick={handleLeave} className="min-h-11 font-bold text-text-muted">Leave Room</button>
      </div>
    </main>
  );
}
