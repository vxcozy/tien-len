'use client';

import { create } from 'zustand';
import { dailyDraw, type AdventureStop } from '../lib/adventure';
import { TienLenGame, SimpleAI, detectCombination, type Difficulty } from '@tienlen/engine';
import type { ClientGameState, Combination } from '@tienlen/shared';
import { canPlayCards, orderHand, toggleCards } from './hand';
import { drawRivals, newSeries, rivalFor, scoreGame, type Series } from '../lib/rivalries';

interface GameStore {
  difficulty: Difficulty;
  series: Series;
  setDifficulty: (difficulty: Difficulty) => void;
  rematch: () => void;
  finishTable: () => void;
  descending: boolean;
  game: TienLenGame | null;
  clientState: ClientGameState | null;
  selectedCardIds: Set<string>;
  mode: 'idle' | 'singleplayer' | 'multiplayer';

  // Actions
  startSinglePlayer: (playerCount?: number) => void;
  adventure?: AdventureStop;
  startAdventure: (stop: AdventureStop) => void;
  exitSinglePlayer: () => void;
  toggleCards: (ids: string[]) => void;
  toggleCard: (cardId: string) => void;
  clearSelection: () => void;
  selectHint: () => boolean;
  playSelected: () => void;
  pass: () => void;
  sortMyHand: () => void;

  // Derived
  getSelectedCombination: () => Combination | null;
  canPlaySelection: () => boolean;
  canPass: () => boolean;
  isMyTurn: () => boolean;
}

function choosePlay(state: ClientGameState, ai: SimpleAI) {
  const danger = state.players.some(player => player.id !== state.myPlayerId &&
    player.isActive && !player.hasPassed && player.handSize === 1);
  return ai.selectPlay(state.myHand, state.currentCombination, state.isFirstTurnOfGame, danger);
}

function seatsFor(rivals: string[]) {
  return [{ id: 'human', name: 'You' }, ...rivals.map((name, i) => ({ id: `ai${i}`, name }))];
}

let aiTimer: ReturnType<typeof setTimeout> | undefined;

export const useGameStore = create<GameStore>((set, get) => {
  // All actions publish through the same path, including the AI's final turn.
  function publish(game: TienLenGame, delay: number) {
    const state = get();
    const clientState = orderHand(game.getStateForPlayer('human'), state.descending);
    set({ clientState, selectedCardIds: new Set(), series: scoreGame(state.series, clientState) });
    if (clientState.phase === 'playing' && game.getCurrentPlayerId() !== 'human') {
      aiTimer = setTimeout(() => takeTurn(game), delay);
    }
  }

  function takeTurn(game: TienLenGame) {
    if (get().game !== game || game.getPhase() !== 'playing') return;
    if (game.getCurrentPlayerId() === 'human') return;
    playRival(game);
    publish(game, 500 + Math.random() * 700);
  }

  function playRival(game: TienLenGame) {
    const id = game.getCurrentPlayerId();
    const state = game.getStateForPlayer(id);
    const rival = rivalFor(state.players[state.currentPlayerIndex].name);
    const play = choosePlay(state, new SimpleAI(rival?.style, get().adventure?.difficulty ?? get().difficulty));
    if (play) game.playCards(id, play);
    else game.pass(id);
  }

  function deal(seats: { id: string; name: string }[], series: Series, adventure?: AdventureStop) {
    clearTimeout(aiTimer);
    const game = new TienLenGame(seats.map(p => p.id), new Map(seats.map(p => [p.id, p.name])), {
      instantWins: {
        dragon: false, fourTwos: false, sixPairs: false, fiveConsecutivePairs: false,
        threeConsecutiveTriples: false, twoPlusBombs: false,
      },
    }, series.games === 0);
    game.start(adventure ? dailyDraw(adventure.seed) : undefined);
    set({ game, series, adventure, mode: 'singleplayer', descending: false,
      selectedCardIds: new Set(), clientState: game.getStateForPlayer('human') });
    if (!get().isMyTurn()) aiTimer = setTimeout(() => takeTurn(game), 800);
  }

  return {
    difficulty: 'classic',
    series: newSeries(),
    setDifficulty: difficulty => {
      if (get().mode === 'idle') set({ difficulty });
    },
    descending: false,
    game: null,
    clientState: null,
    selectedCardIds: new Set(),
    mode: 'idle',

    startSinglePlayer: (playerCount = 4) => {
      const previous = get().clientState?.players.map(player => player.name);
      deal(seatsFor(drawRivals(playerCount - 1, previous)), newSeries());
    },

    startAdventure: stop => deal(seatsFor(stop.rivals), newSeries(), stop),

    rematch: () => {
      const { clientState, series } = get();
      if (clientState?.phase !== 'gameEnd' || get().adventure) return;
      // Rotate the whole ring to put the winner first without swapping neighbors.
      const { players, finishOrder } = clientState;
      const lead = players.findIndex(player => player.id === finishOrder[0]);
      if (lead >= 0) deal([...players.slice(lead), ...players.slice(0, lead)], series);
    },

    finishTable: () => {
      const { game, clientState } = get();
      if (!game || clientState?.phase !== 'playing' || !clientState.finishOrder.includes('human')) return;
      clearTimeout(aiTimer);
      // Once the human is out, run the same decisions without the pauses.
      while (game.getPhase() === 'playing') playRival(game);
      publish(game, 0);
    },

    exitSinglePlayer: () => {
      clearTimeout(aiTimer);
      aiTimer = undefined;
      set({ game: null, clientState: null, selectedCardIds: new Set(), descending: false,
        series: newSeries(), adventure: undefined, mode: 'idle' });
    },

    toggleCard: id => get().toggleCards([id]),
    toggleCards: ids => {
      const { clientState, selectedCardIds, isMyTurn } = get();
      if (!clientState || !isMyTurn()) return;
      const next = toggleCards(clientState, selectedCardIds, ids);
      if (next !== selectedCardIds) set({ selectedCardIds: next });
    },

    clearSelection: () => set({ selectedCardIds: new Set() }),

    selectHint: () => {
      const { clientState, isMyTurn } = get();
      if (!clientState || !isMyTurn()) return false;
      const cards = choosePlay(clientState, new SimpleAI());
      if (!cards) return false;
      set({ selectedCardIds: new Set(cards) });
      return true;
    },

    playSelected: () => {
      const { game, selectedCardIds } = get();
      if (!game || !get().canPlaySelection()) return;

      try {
        game.playCards('human', [...selectedCardIds]);
        publish(game, 800);
      } catch (e) {
        // Invalid play - don't clear selection
        console.warn('Invalid play:', e);
      }
    },

    pass: () => {
      const { game } = get();
      if (!game || !get().canPass()) return;

      try {
        game.pass('human');
        publish(game, 800);
      } catch (e) {
        console.warn('Cannot pass:', e);
      }
    },

    sortMyHand: () => {
      const { clientState, descending } = get();
      if (clientState?.phase !== 'playing') return;
      set({ descending: !descending, clientState: orderHand(clientState, !descending) });
    },

    getSelectedCombination: () => {
      const { clientState, selectedCardIds } = get();
      if (!clientState) return null;
      const cards = clientState.myHand.filter(c => selectedCardIds.has(c.id));
      if (cards.length === 0) return null;
      return detectCombination(cards);
    },

    canPlaySelection: () => {
      const { clientState, selectedCardIds } = get();
      return !!clientState && get().isMyTurn() && canPlayCards(clientState, selectedCardIds);
    },

    canPass: () => {
      const { clientState } = get();
      if (!clientState) return false;
      if (!get().isMyTurn()) return false;
      // Can't pass when leading (no current combination)
      return clientState.currentCombination !== null;
    },

    isMyTurn: () => {
      const { clientState } = get();
      if (clientState?.phase !== 'playing') return false;
      const currentPlayer = clientState.players[clientState.currentPlayerIndex];
      return currentPlayer?.id === 'human';
    },
  };
});
