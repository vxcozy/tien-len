'use client';

import { MotionConfig } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { ClientGameState, Combination, RoomState } from '@tienlen/shared';
import { DateScore } from './date-night';
import { TableReactions } from './table-reactions';
import { playSound, setSoundEnabled, soundEnabled, unlockSound } from '../../lib/sounds';
import { cardVibration, setCardVibration, vibrateCard } from '../../lib/card-vibration';
import { useTableFeedback } from './use-table-feedback';
import { standingsDelay } from './table-feedback';
import { CardFan } from '../card/card-fan';
import { CardGrid } from '../card/card-grid';
import { Standings } from './standings';
import { GameControls } from './game-controls';
import { GameLog } from './game-log';
import { Panel } from './panel';
import { PokerTable } from './poker-table';
import { TableHearts } from './table-hearts';
import { TurnIndicator } from './turn-indicator';
import { Avatar } from './avatar';
import { RivalPanel, type SoloTable } from './solo-series';
import { RivalEffects } from './rival-effects';
import { TableArt } from '../collection/table-art';
import { HandGoals } from '../collection/challenge-progress';
import { collection, useCollection } from '../../stores/collection-store';

interface GameScreenProps {
  state: ClientGameState;
  actions: {
    selectedCardIds: Set<string>;
    toggleCard: (id: string) => void;
    toggleCards: (ids: string[]) => void;
    selectHint?: () => boolean;
    finishTable?: () => void;
    clearSelection: () => void;
    isMyTurn: () => boolean;
    canPlaySelection: () => boolean;
    canPass: () => boolean;
    getSelectedCombination: () => Combination | null;
    playSelected: () => void;
    pass: () => void;
    sortMyHand: () => void;
  };
  code?: string;
  room?: RoomState;
  solo?: SoloTable;
  connected?: boolean;
  error?: string | null;
  onReplay?: () => void;
  onExit: () => void;
}

function VibrationSwitch() {
  const [enabled, setEnabled] = useState(cardVibration);
  if (enabled === null) return null;
  return (
    <button type="button" role="switch" aria-label="Card vibration" aria-checked={enabled}
      className="mb-4 flex min-h-11 w-full items-center justify-between gap-3 rounded-xl bg-white/5 px-3 text-sm font-bold"
      onClick={() => {
        setCardVibration(!enabled);
        setEnabled(!enabled);
      }}>
      Card vibration
      <span className={enabled ? 'text-gold' : 'text-text-muted'}>{enabled ? 'On' : 'Off'}</span>
    </button>
  );
}

function selectionFeedback() {
  vibrateCard('select');
  // A swipe can finish on pointerup before the first click unlocks audio.
  void unlockSound().then(() => playSound('card-select'));
}

function SoundSwitch() {
  const [enabled, setEnabled] = useState(soundEnabled);
  return (
    <button type="button" role="switch" aria-label="Game sounds" aria-checked={enabled}
      className="panel-trigger" onClick={() => {
        setSoundEnabled(!enabled);
        setEnabled(!enabled);
      }}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" />
        {enabled ? <path d="M16 9q3 3 0 6M19 5q6 7 0 14" /> : <path d="m16 10 5 5m0-5-5 5" />}
      </svg>
    </button>
  );
}

export function GameScreen({ state, actions, code, room, solo, connected = true, error, onReplay, onExit }: GameScreenProps) {
  const { table, interruptDeal, rememberHand, closingPlay } = useTableFeedback(state, connected);
  const ended = state.phase === 'gameEnd';
  const { profile, saved } = useCollection();
  const { portrait } = profile.equipped;
  const adventure = solo?.adventure;
  const retry = adventure && profile.adventurePlaces[adventure.index] !== undefined;
  const theme = state.settings.tableForTwo ? 'moonlit' : adventure?.theme ?? profile.equipped.theme;
  const back = state.settings.tableForTwo ? 'moonlit' : adventure?.back ?? profile.equipped.back;
  useEffect(() => {
    if (state.phase === 'gameEnd') collection.finish(state, adventure);
  }, [state, adventure]);
  const hold = ended ? standingsDelay(state.currentCombination) : 0;
  const [results, setResults] = useState(ended);
  if (results && !ended) setResults(false);
  useEffect(() => {
    if (!ended || results) return;
    // Let the last play land before replacing the table with the standings.
    const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : hold;
    const timer = window.setTimeout(() => setResults(true), delay);
    return () => window.clearTimeout(timer);
  }, [ended, hold, results]);
  const [grid, setGrid] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 640px), (pointer: coarse)').matches
  );
  const Hand = grid ? CardGrid : CardFan;
  const current = state.players[state.currentPlayerIndex];
  const partner = code && state.settings.tableForTwo && state.phase === 'playing'
    ? state.players.find(player => player.id !== state.myPlayerId)
    : undefined;
  const myTurn = actions.isMyTurn();
  const place = state.finishOrder.indexOf(state.myPlayerId) + 1;
  const mood = place === 1 ? 'happy' : state.myHand.length === 1 ? 'last-card' : 'idle';
  const message = error || (!connected && 'Reconnecting…');
  const alert = message && <p role="alert" className="text-center text-sm font-bold text-gold">{message}</p>;

  if (results && ended) {
    return <Standings key={state.matchId} state={state} code={code} room={room} connected={connected} alert={alert}
      profile={profile} saved={saved} solo={solo}
      onReplay={onReplay} onExit={onExit} />;
  }

  return (
    <MotionConfig reducedMotion="user">
      <main ref={table} className="match" data-theme={theme} onPointerDownCapture={interruptDeal}
        onClickCapture={unlockSound} onKeyDownCapture={interruptDeal}>
        <TableArt theme={theme} />
        {solo && <RivalEffects state={state} />}
        <header className="flex items-center justify-between gap-2 px-2 py-1">
          {code ? (
            <Panel title="Leave room?" trigger={<span className="text-sm">Exit</span>}>
              <p>Leaving now forfeits your seat.</p>
              <button className="btn-secondary mt-5 w-full" onClick={onExit}>Leave Room</button>
            </Panel>
          ) : (
            <button aria-label={adventure ? 'Back to route' : 'Back to home'} className="size-11 text-3xl" onClick={onExit}>‹</button>
          )}
          {solo ? (
            <>
              <h1 className="sr-only">Tiến Lên Solo</h1>
              <RivalPanel state={state} solo={solo} portrait={portrait} mood={mood} />
            </>
          ) : (
            <h1 className="player-badge font-brush text-lg font-extrabold text-gold max-[480px]:text-sm">
              <Avatar name="You" size="sm" portrait={portrait} mood={mood} />
              <span>{code || 'Tiến Lên'}</span>
            </h1>
          )}
          <TurnIndicator playerName={current.name} isMyTurn={myTurn} />
          <SoundSwitch />
          <Panel title="Play history" trigger={
            <svg viewBox="0 0 24 24" width="23" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M3 4v6h6M4 9a9 9 0 1 1 1 9M12 7v6l4 2"/>
            </svg>
          }>
            <VibrationSwitch />
            {!ended && (adventure && profile.date !== adventure.date ? (
              <p className="mb-4">A new route is ready. This hand won’t count toward today’s goals.</p>
            ) : retry ? (
              <p className="mb-4">Replays can improve your best place. You’ve already earned this stop’s rewards.</p>
            ) : <HandGoals profile={profile} game={state} />)}
            <GameLog history={state.turnHistory} />
          </Panel>
        </header>
        {alert}
        <PokerTable players={state.players} currentPlayerId={current.id} myPlayerId={state.myPlayerId}
          myHandSize={state.myHand.length} back={back} solo={!!solo}
          currentCombination={state.currentCombination ?? closingPlay?.combination ?? null}
          lastPlayedBy={state.lastPlayedBy ?? closingPlay?.playerId ?? null}>
          {partner && state.dateNight && (
            <DateScore key={state.matchId} date={state.dateNight} me={state.myPlayerId} partner={partner} />
          )}
          {partner && state.matchId && connected && (
            <>
              <TableHearts key={state.matchId} matchId={state.matchId} me={state.myPlayerId} partner={partner} />
              <TableReactions key={'reactions-' + state.matchId} matchId={state.matchId} me={state.myPlayerId} partner={partner} />
            </>
          )}
        </PokerTable>
        <section aria-label="Your hand" className="hand-dock">
          {place > 0 ? (
            <div role="status" className="grid min-h-48 place-content-center text-center">
              <p className="font-brush text-3xl font-bold text-gold">You finished #{place}</p>
              {solo && actions.finishTable && !ended ? (
                <button type="button" className="btn-utility mt-3 min-h-12 px-4" onClick={actions.finishTable}>
                  Skip to results
                </button>
              ) : <p className="text-sm text-text-muted">Waiting for the final standings…</p>}
            </div>
          ) : (
            <>
              <Hand cards={state.myHand} selectedCardIds={actions.selectedCardIds}
                onToggleRange={ids => {
                  actions.toggleCards(ids);
                  selectionFeedback();
                }}
                onToggleSelect={id => { actions.toggleCard(id); selectionFeedback(); }} disabled={!myTurn} />
              <GameControls
                deadline={connected && !ended ? state.turnDeadline : undefined}
                grid={grid} onSwitchView={() => setGrid(value => !value)}
                canPlay={actions.canPlaySelection()} canPass={actions.canPass()} isMyTurn={myTurn}
                opening={state.isFirstTurnOfGame} selectedCount={actions.selectedCardIds.size}
                selectedCombination={actions.getSelectedCombination()}
                onHint={actions.selectHint} onClear={actions.clearSelection}
                onPlay={() => { rememberHand(); actions.playSelected(); }}
                onPass={actions.pass} onSort={actions.sortMyHand}
              />
            </>
          )}
        </section>
      </main>
    </MotionConfig>
  );
}
