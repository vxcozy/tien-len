'use client';

import { MotionConfig } from 'framer-motion';
import { useState } from 'react';
import type { ClientGameState, Combination } from '@tienlen/shared';
import { CardFan } from '../card/card-fan';
import { CardGrid } from '../card/card-grid';
import { Avatar } from './avatar';
import { Confetti } from './confetti';
import { GameControls } from './game-controls';
import { GameLog } from './game-log';
import { Panel } from './panel';
import { PokerTable } from './poker-table';
import { TurnIndicator } from './turn-indicator';

interface GameScreenProps {
  state: ClientGameState;
  actions: {
    selectedCardIds: Set<string>;
    toggleCard: (id: string) => void;
    isMyTurn: () => boolean;
    canPlaySelection: () => boolean;
    canPass: () => boolean;
    getSelectedCombination: () => Combination | null;
    playSelected: () => void;
    pass: () => void;
    sortMyHand: () => void;
  };
  code?: string;
  connected?: boolean;
  error?: string | null;
  onReplay?: () => void;
  onExit: () => void;
}

export function GameScreen({ state, actions, code, connected = true, error, onReplay, onExit }: GameScreenProps) {
  const [grid, setGrid] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 640px), (pointer: coarse)').matches
  );
  const Hand = grid ? CardGrid : CardFan;
  const current = state.players[state.currentPlayerIndex];
  const myTurn = actions.isMyTurn();
  const place = state.finishOrder.indexOf(state.myPlayerId) + 1;
  const message = error || (!connected && 'Reconnecting…');
  const alert = message && <p role="alert" className="text-center text-sm font-bold text-gold">{message}</p>;

  if (state.phase === 'gameEnd') {
    const won = state.finishOrder[0] === state.myPlayerId;
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center p-5">
        <Confetti active={won} />
        <div className="flex w-full max-w-sm flex-col gap-5 text-center">
          <h1 className="font-brush text-5xl font-extrabold text-gold">{won ? 'You Won!' : 'Game Over'}</h1>
          <ol className="divide-y divide-border rounded-3xl bg-background/70 px-4">
            {state.finishOrder.map((id, i) => {
              const name = state.players.find(player => player.id === id)?.name ?? 'Player';
              return (
                <li key={id} className="flex items-center gap-3 py-2">
                  <span className="w-7 font-bold text-gold">#{i + 1}</span>
                  <Avatar name={name} size="sm" />
                  <span className="truncate font-semibold">{name}</span>
                  {id === state.myPlayerId && name !== 'You' && <span className="text-text-muted">(you)</span>}
                </li>
              );
            })}
          </ol>
          {alert}
          {onReplay ? (
            <button className="btn-primary py-3 text-xl" disabled={!connected} onClick={onReplay}>Play Again</button>
          ) : <p>Waiting for the host to start a rematch.</p>}
          <button className="min-h-11 font-bold text-text-muted" onClick={onExit}>{code ? 'Leave Room' : 'Back to home'}</button>
        </div>
      </main>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <main className="match">
        <header className="flex items-center justify-between gap-2 px-2 py-1">
          {code ? (
            <Panel title="Leave room?" trigger={<span className="text-sm">Exit</span>}>
              <p>Leaving now forfeits your seat.</p>
              <button className="btn-secondary mt-5 w-full" onClick={onExit}>Leave Room</button>
            </Panel>
          ) : (
            <button aria-label="Back to home" className="size-11 text-3xl" onClick={onExit}>‹</button>
          )}
          <h1 className="font-brush text-lg font-extrabold text-gold">{code || 'Tiến Lên'}</h1>
          <TurnIndicator playerName={current.name} isMyTurn={myTurn} />
          <Panel title="Play history" trigger={
            <svg viewBox="0 0 24 24" width="23" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M3 4v6h6M4 9a9 9 0 1 1 1 9M12 7v6l4 2"/>
            </svg>
          }>
            <GameLog history={state.turnHistory} />
          </Panel>
        </header>
        {alert}
        <PokerTable players={state.players} currentPlayerId={current.id} myPlayerId={state.myPlayerId}
          currentCombination={state.currentCombination} lastPlayedBy={state.lastPlayedBy} />
        <section aria-label="Your hand" className="hand-dock">
          {place > 0 ? (
            <div role="status" className="grid min-h-48 place-content-center text-center">
              <p className="font-brush text-3xl font-bold text-gold">You finished #{place}</p>
              <p className="text-sm text-text-muted">Waiting for the final standings…</p>
            </div>
          ) : (
            <>
              <Hand cards={state.myHand} selectedCardIds={actions.selectedCardIds}
                onToggleSelect={actions.toggleCard} disabled={!myTurn} />
              <GameControls
                grid={grid} onSwitchView={() => setGrid(value => !value)}
                canPlay={actions.canPlaySelection()} canPass={actions.canPass()} isMyTurn={myTurn}
                opening={state.isFirstTurnOfGame} selectedCount={actions.selectedCardIds.size}
                selectedCombination={actions.getSelectedCombination()}
                onPlay={actions.playSelected} onPass={actions.pass} onSort={actions.sortMyHand}
              />
            </>
          )}
        </section>
      </main>
    </MotionConfig>
  );
}
