'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useGameStore } from '@/stores/game-store';
import { GameScreen } from '@/components/game/game-screen';

export default function GamePage() {
  const router = useRouter();
  const game = useGameStore();
  const { clientState, startSinglePlayer, exitSinglePlayer } = game;

  useEffect(() => {
    startSinglePlayer(4);
    // Browser Back and switching to the collection also end this table.
    return exitSinglePlayer;
  }, [startSinglePlayer, exitSinglePlayer]);

  if (!clientState) return <p role="status" className="grid h-dvh place-items-center">Dealing cards…</p>;

  return (
    <GameScreen state={clientState} actions={game}
      solo={{ series: game.series, difficulty: game.difficulty, newRivals: () => startSinglePlayer(4) }}
      onReplay={game.rematch} onExit={() => router.push('/')} />
  );
}
