'use client';

import { create } from 'zustand';
import { TienLenGame, SimpleAI, detectCombination } from '@tienlen/engine';
import type { ClientGameState, Combination } from '@tienlen/shared';
import { canPlayCards, orderHand } from './hand';

interface GameStore {
  descending: boolean;
  game: TienLenGame | null;
  clientState: ClientGameState | null;
  selectedCardIds: Set<string>;
  mode: 'idle' | 'singleplayer' | 'multiplayer';

  // Actions
  startSinglePlayer: (playerCount?: number) => void;
  exitSinglePlayer: () => void;
  selectCard: (cardId: string) => void;
  deselectCard: (cardId: string) => void;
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

const opponents: Record<string, SimpleAI> = {
  Minh: new SimpleAI('bold'),
  Linh: new SimpleAI('careful'),
  Duc: new SimpleAI(),
  Hoa: new SimpleAI('bold'),
  Tuan: new SimpleAI('careful'),
  Mai: new SimpleAI(),
  Nam: new SimpleAI('bold'),
};

function choosePlay(state: ClientGameState, ai: SimpleAI) {
  const danger = state.players.some(player => player.id !== state.myPlayerId &&
    player.isActive && !player.hasPassed && player.handSize === 1);
  return ai.selectPlay(state.myHand, state.currentCombination, state.isFirstTurnOfGame, danger);
}

let aiTimer: ReturnType<typeof setTimeout> | undefined;

export const useGameStore = create<GameStore>((set, get) => ({
  descending: false,
  game: null,
  clientState: null,
  selectedCardIds: new Set(),
  mode: 'idle',

  startSinglePlayer: (playerCount = 4) => {
    clearTimeout(aiTimer);
    const playerIds = ['human', ...Array.from({ length: playerCount - 1 }, (_, i) => `ai${i}`)];
    const shuffledNames = Object.keys(opponents).sort(() => Math.random() - 0.5);
    const playerNames = new Map<string, string>([
      ['human', 'You'],
      ...playerIds.slice(1).map((id, i) => [id, shuffledNames[i]] as [string, string]),
    ]);

    const game = new TienLenGame(playerIds, playerNames, {
      instantWins: {
        dragon: false, fourTwos: false, sixPairs: false,
        fiveConsecutivePairs: false, threeConsecutiveTriples: false, twoPlusBombs: false,
      },
    }, true);

    game.start();

    set({
      game,
      descending: false,
      clientState: game.getStateForPlayer('human'),
      selectedCardIds: new Set(),
      mode: 'singleplayer',
    });

    // If it's not the human's turn, trigger AI
    const state = get();
    if (state.game && !state.isMyTurn()) {
      aiTimer = setTimeout(() => processAITurns(game, get, set), 800);
    }
  },

  exitSinglePlayer: () => {
    clearTimeout(aiTimer);
    aiTimer = undefined;
    set({ game: null, clientState: null, selectedCardIds: new Set(), descending: false, mode: 'idle' });
  },

  selectCard: (cardId) => {
    if (!get().isMyTurn() || !get().clientState?.myHand.some(card => card.id === cardId)) return;
    set(state => {
      const newSet = new Set(state.selectedCardIds);
      newSet.add(cardId);
      return { selectedCardIds: newSet };
    });
  },

  deselectCard: (cardId) => {
    set(state => {
      const newSet = new Set(state.selectedCardIds);
      newSet.delete(cardId);
      return { selectedCardIds: newSet };
    });
  },

  toggleCard: (cardId) => {
    const { selectedCardIds } = get();
    if (selectedCardIds.has(cardId)) {
      get().deselectCard(cardId);
    } else {
      get().selectCard(cardId);
    }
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
      set({
        clientState: orderHand(game.getStateForPlayer('human'), get().descending),
        selectedCardIds: new Set(),
      });

      // Process AI turns after a delay
      if (game.getPhase() === 'playing') {
        aiTimer = setTimeout(() => processAITurns(game, get, set), 800);
      }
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
      set({
        clientState: orderHand(game.getStateForPlayer('human'), get().descending),
        selectedCardIds: new Set(),
      });

      // Process AI turns
      if (game.getPhase() === 'playing') {
        aiTimer = setTimeout(() => processAITurns(game, get, set), 800);
      }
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
}));

/** Process AI turns sequentially with delays */
function processAITurns(
  game: TienLenGame,
  get: () => GameStore,
  set: (partial: Partial<GameStore>) => void,
) {
  if (get().game !== game || game.getPhase() !== 'playing') return;

  const currentId = game.getCurrentPlayerId();
  if (currentId === 'human') return;

  const aiState = game.getStateForPlayer(currentId);
  const name = aiState.players[aiState.currentPlayerIndex].name;
  const play = choosePlay(aiState, opponents[name] ?? new SimpleAI());
  if (play) game.playCards(currentId, play);
  else game.pass(currentId);

  // Update client state
  set({ clientState: orderHand(game.getStateForPlayer('human'), get().descending) });

  // Continue processing if not human's turn and game not over
  if (game.getPhase() === 'playing' && game.getCurrentPlayerId() !== 'human') {
    const delay = 500 + Math.random() * 700;
    aiTimer = setTimeout(() => processAITurns(game, get, set), delay);
  }
}
