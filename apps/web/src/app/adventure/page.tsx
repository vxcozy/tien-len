'use client';

import { useEffect } from 'react';
import { AdventureMap } from '../../components/game/adventure-map';
import { GameScreen } from '../../components/game/game-screen';
import { adventureRoute, type AdventureStop } from '../../lib/adventure';
import { unlockSound } from '../../lib/sounds';
import { collection, useCollection } from '../../stores/collection-store';
import { useGameStore } from '../../stores/game-store';

export default function AdventurePage() {
  const game = useGameStore();
  const { adventure, clientState, exitSinglePlayer, startAdventure } = game;
  const { profile, saved } = useCollection();
  useEffect(() => exitSinglePlayer, [exitSinglePlayer]);

  function enter(stop: AdventureStop) {
    // A tab left asleep overnight can still be showing yesterday’s route.
    collection.refresh();
    const current = collection.store.getState().profile;
    if (current.date !== stop.date || stop.index > current.adventurePlaces.length) {
      exitSinglePlayer();
      return;
    }
    void unlockSound();
    startAdventure(stop);
  }

  if (!adventure || !clientState) {
    return <AdventureMap profile={profile} saved={saved} onEnter={enter} />;
  }

  return (
    <GameScreen key={clientState.matchId} state={clientState} actions={game}
      solo={{ series: game.series, difficulty: adventure.difficulty, adventure,
        nextStop: () => enter(adventureRoute(adventure.date)[adventure.index + 1]) }}
      onReplay={() => enter(adventure)} onExit={exitSinglePlayer} />
  );
}
