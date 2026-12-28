import type {
  GamePhase,
  GameEvent,
  GameSettings,
  ClientGameState,
  InternalGameState,
  PlayerState,
  PlayStats,
  TurnHistoryEntry,
} from '@tienlen/shared';
import { DEFAULT_GAME_SETTINGS } from '@tienlen/shared';
import { createDeck, shuffle, deal } from './deck';
import { sortHand, findCardsInHand, removeCardsFromHand, findThreeOfSpades } from './card-utils';
import { detectCombination } from './combination';
import { canBeat, isValidFirstPlay } from './validator';
import { checkInstantWin } from './instant-wins';

export class TienLenGame {
  readonly matchId = globalThis.crypto.getRandomValues(new Uint32Array(4)).join('-');
  private state: InternalGameState;
  private finishedAt?: number;
  private readonly forfeits: string[] = [];

  constructor(
    playerIds: string[],
    playerNames: Map<string, string>,
    settings: Partial<GameSettings> = {},
    isFirstGame = true,
  ) {
    const mergedSettings: GameSettings = { ...DEFAULT_GAME_SETTINGS, ...settings };

    this.state = {
      phase: 'waiting',
      playerIds: [...playerIds],
      playerNames: new Map(playerNames),
      hands: new Map(),
      currentPlayerIndex: 0,
      currentCombination: null,
      lastPlayedBy: null,
      passedPlayerIds: new Set(),
      isFirstGame,
      isFirstTurnOfGame: true,
      turnHistory: [],
      finishOrder: [],
      activePlayers: [...playerIds],
      settings: mergedSettings,
      cardsPlayedByPlayer: new Map(),
      lockedPlayerIds: new Set(),
    };

    // Initialize cards-played counters
    for (const id of playerIds) {
      this.state.cardsPlayedByPlayer.set(id, 0);
    }
  }

  /** Start the game: shuffle, deal, check instant wins, determine first player */
  start(random = Math.random): GameEvent[] {
    const events: GameEvent[] = [];
    const deck = shuffle(createDeck(), random);
    const { hands } = deal(deck, this.state.playerIds.length, 13);

    // Assign and sort hands
    for (let i = 0; i < this.state.playerIds.length; i++) {
      this.state.hands.set(this.state.playerIds[i], sortHand(hands[i]));
    }

    this.state.phase = 'dealing';
    events.push({ type: 'cards_dealt' });

    // Check instant wins
    for (const playerId of this.state.playerIds) {
      const hand = this.state.hands.get(playerId)!;
      const instantWin = checkInstantWin(hand, this.state.settings);
      if (instantWin) {
        events.push({
          type: 'instant_win',
          playerId,
          data: { winType: instantWin, cards: hand },
        });
        // Instant win: this player wins immediately
        this.state.finishOrder.push(playerId);
        this.state.hands.set(playerId, []);
        this.state.activePlayers = this.state.activePlayers.filter(id => id !== playerId);

        if (this.endGameIfNeeded(events)) return events;
      }
    }

    // On a rematch the caller seats the previous winner first.
    const { activePlayers, playerIds, settings, isFirstGame } = this.state;
    let firstPlayer = activePlayers[0];
    this.state.isFirstTurnOfGame = false;
    if (isFirstGame || !settings.winnerLeads) {
      const holder = findThreeOfSpades(activePlayers.map(id => this.state.hands.get(id)!));
      // The 3 may be undealt or in an instant winner's hand.
      this.state.isFirstTurnOfGame = holder >= 0;
      firstPlayer = activePlayers[holder] ?? activePlayers[Math.floor(Math.random() * activePlayers.length)];
    }
    this.state.currentPlayerIndex = playerIds.indexOf(firstPlayer);

    this.state.phase = 'playing';

    events.push({
      type: 'game_started',
      data: { firstPlayerId: this.getCurrentPlayerId() },
    });

    events.push({
      type: 'turn_changed',
      playerId: this.getCurrentPlayerId(),
    });

    return events;
  }

  /** Play cards from the current player's hand */
  playCards(playerId: string, cardIds: string[]): GameEvent[] {
    const events: GameEvent[] = [];

    // Validate it's this player's turn
    if (playerId !== this.getCurrentPlayerId()) {
      throw new Error('Not your turn');
    }

    if (this.state.phase !== 'playing') {
      throw new Error('Game is not in playing phase');
    }

    // Validate cards exist in hand
    const hand = this.state.hands.get(playerId);
    if (!hand) throw new Error('Player not found');

    const cards = findCardsInHand(hand, cardIds);
    if (!cards) throw new Error('Cards not found in hand');

    // Detect combination
    const combination = detectCombination(cards);
    if (!combination) throw new Error('Invalid card combination');

    if (!isValidFirstPlay(cards, this.state.isFirstTurnOfGame)) {
      throw new Error('First play of the game must include the 3 of Spades');
    }

    // Validate it beats the current combination
    if (!canBeat(combination, this.state.currentCombination)) {
      throw new Error('This combination does not beat the current play');
    }

    // Execute the play
    const newHand = removeCardsFromHand(hand, cardIds);
    this.state.hands.set(playerId, newHand);
    this.state.currentCombination = combination;
    this.state.lastPlayedBy = playerId;
    // NOTE: Do NOT clear passedPlayerIds here - passing locks you out of the round
    this.state.isFirstTurnOfGame = false;

    // Track cards played by this player
    const prevCount = this.state.cardsPlayedByPlayer.get(playerId) ?? 0;
    this.state.cardsPlayedByPlayer.set(playerId, prevCount + cards.length);

    const historyEntry: TurnHistoryEntry = {
      playerId,
      playerName: this.state.playerNames.get(playerId) ?? playerId,
      action: 'play',
      combination,
      timestamp: Date.now(),
    };
    this.state.turnHistory.push(historyEntry);

    events.push({
      type: 'cards_played',
      playerId,
      data: { cards, combination, handSize: newHand.length },
    });

    // Check if player finished
    if (newHand.length === 0) {
      this.state.finishOrder.push(playerId);
      this.state.activePlayers = this.state.activePlayers.filter(id => id !== playerId);

      // Check for locked players: any active player who has played 0 cards
      this.detectLockedPlayers();

      events.push({
        type: 'player_finished',
        playerId,
        data: { position: this.state.finishOrder.length },
      });

      if (this.endGameIfNeeded(events)) return events;
    }

    this.advanceTurn(events);
    return events;
  }

  /** Current player passes */
  pass(playerId: string): GameEvent[] {
    const events: GameEvent[] = [];

    if (playerId !== this.getCurrentPlayerId()) {
      throw new Error('Not your turn');
    }

    if (this.state.phase !== 'playing') {
      throw new Error('Game is not in playing phase');
    }

    // Cannot pass if you're leading (no combination on table)
    if (this.state.currentCombination === null) {
      throw new Error('Cannot pass when leading');
    }

    this.state.passedPlayerIds.add(playerId);

    const historyEntry: TurnHistoryEntry = {
      playerId,
      playerName: this.state.playerNames.get(playerId) ?? playerId,
      action: 'pass',
      timestamp: Date.now(),
    };
    this.state.turnHistory.push(historyEntry);

    events.push({ type: 'player_passed', playerId });

    this.advanceTurn(events);
    return events;
  }

  /** Remove a player from play. The first player to forfeit places last. */
  forfeit(playerId: string): void {
    const { phase, activePlayers, passedPlayerIds } = this.state;
    if (phase !== 'playing' || !activePlayers.includes(playerId)) return;

    this.state.activePlayers = activePlayers.filter(id => id !== playerId);
    passedPlayerIds.delete(playerId);
    this.forfeits.unshift(playerId);
    if (this.endGameIfNeeded()) return;

    if (this.getCurrentPlayerId() === playerId) {
      this.state.isFirstTurnOfGame = false;
      this.advanceTurn();
    }
  }

  private playStats(playerId: string): PlayStats {
    const stats = { cards: 0, red: 0, black: 0, twos: 0, groups: 0, pairs: 0, straights: 0 };
    for (const turn of this.state.turnHistory) {
      if (turn.playerId !== playerId || !turn.combination) continue;
      const { cards, type } = turn.combination;
      stats.cards += cards.length;
      if (cards.length > 1) stats.groups++;
      if (type === 'pair') stats.pairs++;
      if (type === 'sequence') stats.straights++;
      for (const card of cards) {
        if (card.suit === 'hearts' || card.suit === 'diamonds') stats.red++;
        else stats.black++;
        if (card.rank === '2') stats.twos++;
      }
    }
    return stats;
  }

  /** Get game state redacted for a specific player */
  getStateForPlayer(playerId: string): ClientGameState {
    const players: PlayerState[] = this.state.playerIds.map(id => ({
      id,
      name: this.state.playerNames.get(id) ?? id,
      handSize: this.state.hands.get(id)?.length ?? 0,
      isActive: this.state.activePlayers.includes(id),
      hasPassed: this.state.passedPlayerIds.has(id),
      finishPosition: this.getFinishPosition(id),
      isLocked: this.state.lockedPlayerIds.has(id),
    }));

    return {
      matchId: this.matchId,
      finishedAt: this.finishedAt,
      phase: this.state.phase,
      players,
      myHand: sortHand(this.state.hands.get(playerId) ?? []),
      myPlayStats: this.playStats(playerId),
      myPlayerId: playerId,
      currentPlayerIndex: this.state.currentPlayerIndex,
      currentCombination: this.state.currentCombination,
      lastPlayedBy: this.state.lastPlayedBy,
      passedPlayerIds: [...this.state.passedPlayerIds],
      isFirstGame: this.state.isFirstGame,
      isFirstTurnOfGame: this.state.isFirstTurnOfGame,
      turnHistory: this.state.turnHistory.slice(-20), // Last 20 entries
      finishOrder: [...this.state.finishOrder],
      settings: this.state.settings,
      lockedPlayerIds: [...this.state.lockedPlayerIds],
    };
  }

  /** Get full internal state (server-only) */
  getFullState(): InternalGameState {
    return this.state;
  }

  /** Get the current player's ID */
  getCurrentPlayerId(): string {
    return this.state.playerIds[this.state.currentPlayerIndex];
  }

  /** Get the game phase */
  getPhase(): GamePhase {
    return this.state.phase;
  }

  /** Get finish order */
  getFinishOrder(): string[] {
    return [...this.state.finishOrder];
  }

  /** Get active player IDs */
  getActivePlayers(): string[] {
    return [...this.state.activePlayers];
  }

  /** Check if it's a specific player's turn */
  isPlayerTurn(playerId: string): boolean {
    return this.state.phase === 'playing' && this.getCurrentPlayerId() === playerId;
  }

  /** Check if the current player must play (leading the round) */
  isLeading(): boolean {
    return this.state.currentCombination === null;
  }

  // --- Private methods ---

  private endGameIfNeeded(events?: GameEvent[]): boolean {
    const { activePlayers, finishOrder, playerIds } = this.state;
    // Winner Takes All ends on the first finish. The remaining players
    // share the loss and must not be assigned invented finishing places.
    const firstOut = this.state.settings.stake && finishOrder.length > 0;
    if (!firstOut && activePlayers.length > 1) return false;
    if (!firstOut) finishOrder.push(...activePlayers, ...this.forfeits);
    this.state.phase = 'gameEnd';
    this.finishedAt = Date.now();
    this.state.currentPlayerIndex = playerIds.indexOf(activePlayers[0]);
    events?.push({ type: 'game_over', data: { finishOrder: [...finishOrder] } });
    return true;
  }

  private advanceTurn(events?: GameEvent[]): void {
    const { activePlayers, passedPlayerIds, lastPlayedBy, playerIds } = this.state;
    const canRespond = activePlayers.some(id => id !== lastPlayedBy && !passedPlayerIds.has(id));

    if (lastPlayedBy !== null && !canRespond) {
      events?.push({ type: 'round_won', playerId: lastPlayedBy });
      this.state.currentCombination = null;
      this.state.lastPlayedBy = null;
      passedPlayerIds.clear();

      // If the winner left play, the next active seat inherits the lead.
      this.state.currentPlayerIndex = playerIds.indexOf(lastPlayedBy);
      if (!activePlayers.includes(lastPlayedBy)) this.advanceSeat();
    } else {
      this.advanceSeat();
    }

    events?.push({ type: 'turn_changed', playerId: this.getCurrentPlayerId() });
  }

  private advanceSeat(): void {
    const { playerIds, activePlayers, passedPlayerIds, currentPlayerIndex } = this.state;
    for (let offset = 1; offset <= playerIds.length; offset++) {
      const seat = (currentPlayerIndex + offset) % playerIds.length;
      const id = playerIds[seat];
      if (activePlayers.includes(id) && !passedPlayerIds.has(id)) {
        this.state.currentPlayerIndex = seat;
        return;
      }
    }
    throw new Error('No eligible player for the next turn');
  }

  /** Detect players who are "locked" - haven't played any cards when someone finishes */
  private detectLockedPlayers(): void {
    for (const id of this.state.activePlayers) {
      const cardsPlayed = this.state.cardsPlayedByPlayer.get(id) ?? 0;
      if (cardsPlayed === 0) {
        this.state.lockedPlayerIds.add(id);
      }
    }
  }

  private getFinishPosition(playerId: string): number | null {
    const index = this.state.finishOrder.indexOf(playerId);
    return index >= 0 ? index + 1 : null;
  }
}
