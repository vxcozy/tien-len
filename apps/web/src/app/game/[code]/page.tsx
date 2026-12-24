'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useGameStore } from '@/stores/game-store';
import { GameScreen } from '@/components/game/game-screen';

export default function GamePage() {
  const router = useRouter();
  const game = useGameStore();
  const { clientState, startSinglePlayer } = game;

  useEffect(() => {
    const session = useGameStore.getState();
    if (session.mode === 'idle' || session.clientState?.phase === 'gameEnd') startSinglePlayer(4);
  }, [startSinglePlayer]);

  if (!clientState) return <p role="status" className="grid h-dvh place-items-center">Dealing cards…</p>;

  return (
    <GameScreen state={clientState} actions={game}
      onReplay={() => startSinglePlayer(4)} onExit={() => {
        game.exitSinglePlayer();
        router.push('/');
      }} />
  );
}
