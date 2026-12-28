import { TienLenGame } from '@tienlen/engine';
import type { PlayerRecord, GameSettings, ClientGameState, RoomState, RoomPlayer, TableHeart, TableReaction } from '@tienlen/shared';
import {
  DEFAULT_GAME_SETTINGS, HEART_COOLDOWN_MS, HEART_REPLY_MS,
  REACTION_COOLDOWN_MS, REACTIONS, RECONNECT_TIMEOUT_MS,
} from '@tienlen/shared';

type SettingsUpdate = Partial<Omit<GameSettings, 'instantWins'>> & {
  instantWins?: Partial<GameSettings['instantWins']>;
};

export class Room {
  readonly code: string;
  hostId: string;
  readonly createdAt: number;

  private records?: Map<string, PlayerRecord>;
  private chops = new Map<string, number>();
  private biggest = 0;
  private matched = false;
  get publicMatch() { return this.matched; }
  private players: Map<string, RoomPlayer> = new Map();
  private game: TienLenGame | null = null;
  private settings: GameSettings;
  private previousWinner?: string;
  private earlierWinners: string[] = [];
  private interrupted = false;
  private rematchOffer?: RoomState['rematchOffer'];
  private lastReactionAt = new Map<string, number>();
  private lastHeartAt = new Map<string, number>();
  private pairedHearts = 0;
  private awaitingReply?: { playerId: string; until: number };
  private disconnectTimers: Map<string, NodeJS.Timeout> = new Map();
  private turn?: { playerId: string; deadline: number; timer: NodeJS.Timeout };

  constructor(code: string, hostId: string, hostName: string, private readonly onAutoMove?: (room: Room) => void,
    private readonly onPublicFinish?: (room: Room) => Map<string, PlayerRecord>) {
    this.code = code;
    this.hostId = hostId;
    this.createdAt = Date.now();
    this.settings = { ...DEFAULT_GAME_SETTINGS };
    this.players.set(hostId, {
      id: hostId,
      name: hostName,
      isHost: true,
      isReady: false,
      isConnected: true,
    });
  }

  // --- Player management ---

  addPlayer(id: string, name: string): void {
    if (this.players.size >= this.settings.maxPlayers) {
      throw new Error('Room is full');
    }
    if (this.game) {
      throw new Error('Game already in progress');
    }
    this.players.set(id, {
      id,
      name,
      isHost: false,
      isReady: false,
      isConnected: true,
    });
  }

  removePlayer(id: string): void {
    if (!this.players.has(id)) return;
    this.rematchOffer = undefined;
    if (this.isGameInProgress()) this.interrupted = true;
    this.game?.forfeit(id);
    if (!this.isGameInProgress() || this.turn?.playerId === id) this.startTurnClock();
    this.clearDisconnectTimer(id);
    this.players.delete(id);
    if (id === this.hostId && !this.isEmpty()) {
      const remaining = [...this.players.values()];
      const host = remaining.find(player => player.isConnected) ?? remaining[0];
      this.hostId = host.id;
      host.isHost = true;
      host.isReady = false;
    }
  }

  markDisconnected(id: string, onTimeout: () => void): void {
    const player = this.players.get(id);
    if (!player?.isConnected) return;

    player.isConnected = false;
    this.rematchOffer = undefined;
    this.awaitingReply = undefined;
    const timer = setTimeout(onTimeout, RECONNECT_TIMEOUT_MS);
    this.disconnectTimers.set(id, timer);
  }

  markReconnected(id: string): boolean {
    const player = this.players.get(id);
    if (!player) return false;

    player.isConnected = true;
    this.clearDisconnectTimer(id);
    if (this.turn?.playerId === id && Date.now() >= this.turn.deadline) this.expireTurn();
    return true;
  }

  setReady(id: string, ready: boolean): void {
    const player = this.players.get(id);
    if (player) player.isReady = ready;
  }

  renameWaitingPlayer(id: string, name: string): void {
    // A dealt game has its own snapshot of the player names.
    const player = this.players.get(id);
    if (player && !this.game) player.name = name;
  }

  hasPlayer(id: string): boolean {
    return this.players.has(id);
  }

  getPlayer(id: string): RoomPlayer | undefined {
    return this.players.get(id);
  }

  getPlayerIds(): string[] {
    return [...this.players.keys()];
  }

  getPlayerCount(): number {
    return this.players.size;
  }

  isEmpty(): boolean {
    return this.players.size === 0;
  }

  // --- Settings ---

  updateSettings(updates: SettingsUpdate): void {
    if (this.game) throw new Error('Cannot change settings during a game');
    if (this.settings.tableForTwo && updates.maxPlayers !== undefined && updates.maxPlayers !== 2) {
      throw new Error('Table for Two has exactly two seats');
    }
    if (updates.tableForTwo) updates = { ...updates, maxPlayers: 2 };
    if (updates.maxPlayers !== undefined && updates.maxPlayers < this.players.size) {
      throw new Error('Too many players for this room size');
    }
    this.settings = {
      ...this.settings,
      ...updates,
      instantWins: { ...this.settings.instantWins, ...updates.instantWins },
    };
  }

  getSettings(): GameSettings {
    return { ...this.settings };
  }

  // --- Game lifecycle ---

  canStart(): boolean {
    if (this.game) return false;
    if (this.players.size < 2) return false;
    // All non-host players must be ready
    for (const [id, player] of this.players) {
      if (!player.isConnected || (id !== this.hostId && !player.isReady)) return false;
    }
    return true;
  }

  startGame(publicMatch = false): void {
    if (!this.canStart()) throw new Error('Cannot start game');

    this.matched = publicMatch;
    const seats = this.getPlayerIds();
    const winnerIndex = this.previousWinner ? seats.indexOf(this.previousWinner) : -1;
    // The engine starts a rematch at seat zero. Preserve the circular turn order.
    const playerIds = !this.settings.winnerLeads || winnerIndex <= 0
      ? seats
      : seats.slice(winnerIndex).concat(seats.slice(0, winnerIndex));
    const playerNames = new Map(
      [...this.players.entries()].map(([id, p]) => [id, p.name]),
    );

    this.game = new TienLenGame(playerIds, playerNames, this.settings, winnerIndex < 0);
    this.interrupted = false;
    this.rematchOffer = undefined;
    this.lastReactionAt.clear();
    this.lastHeartAt.clear();
    if (!this.earlierWinners.length) this.pairedHearts = 0;
    this.awaitingReply = undefined;
    this.game.start();
    this.startTurnClock();
  }

  getGameStateForPlayer(playerId: string): ClientGameState | null {
    if (!this.game || !this.hasPlayer(playerId)) return null;
    const state = this.game.getStateForPlayer(playerId);
    if (this.settings.tableForTwo && state.phase === 'gameEnd') state.pairedHearts = this.pairedHearts;
    if (this.settings.bestOf) state.dateNight = this.dateNightScore();
    if (this.records) state.publicRecord = this.records.get(playerId);
    if (this.turn) state.turnDeadline = this.turn.deadline;
    return state;
  }

  private bothOnline(): boolean {
    return this.players.size === 2 && [...this.players.values()].every(player => player.isConnected);
  }

  private canReact(playerId: string, matchId: string): boolean {
    return !!this.settings.tableForTwo && this.isGameInProgress() && this.game?.matchId === matchId &&
      this.hasPlayer(playerId) && this.bothOnline();
  }

  react(playerId: string, matchId: string, kind: unknown): TableReaction | null {
    if (!this.isGameInProgress() || this.game?.matchId !== matchId ||
      !this.players.get(playerId)?.isConnected ||
      ![...this.players.values()].some(p => p.id !== playerId && p.isConnected)) return null;
    const reaction = REACTIONS.find(value => value === kind);
    if (!reaction) return null;
    const now = Date.now();
    const last = this.lastReactionAt.get(playerId);
    if (last !== undefined && now - last < REACTION_COOLDOWN_MS) return null;
    this.lastReactionAt.set(playerId, now);
    return { matchId, playerId, kind: reaction };
  }

  sendHeart(playerId: string, matchId: string): TableHeart | null {
    if (!this.canReact(playerId, matchId)) return null;

    const now = Date.now();
    const last = this.lastHeartAt.get(playerId);
    if (last !== undefined && now - last < HEART_COOLDOWN_MS) return null;

    const pending = this.awaitingReply;
    const paired = !!pending && pending.playerId !== playerId && now < pending.until;
    if (paired) this.pairedHearts++;
    this.lastHeartAt.set(playerId, now);
    this.awaitingReply = paired ? undefined : { playerId, until: now + HEART_REPLY_MS };
    return { matchId, playerId, paired };
  }

  publicResult() {
    if (!this.publicMatch || !this.game || !this.isGameOver()) throw new Error('No public result');
    const state = this.game.getFullState();
    const winner = state.finishOrder[0];
    return {
      matchId: this.game.matchId,
      ...(this.settings.stake && { stake: this.settings.stake }),
      played: state.hands.get(winner)?.length === 0,
      seats: state.playerIds.map(id => ({
        id, nickname: state.playerNames.get(id)!, won: id === winner,
        chops: this.chops.get(id) ?? 0, biggest: id === winner ? this.biggest : 0,
        forfeited: !state.activePlayers.includes(id) && state.hands.get(id)!.length > 0,
      })),
    };
  }

  getFinishOrder(): string[] {
    return this.game?.getFinishOrder() ?? [];
  }

  playCards(playerId: string, cardIds: string[]): void {
    this.checkDeadline(playerId);
    this.applyPlay(playerId, cardIds);
    this.startTurnClock();
  }

  // Manual and timed plays both update records before the clock settles a win.
  private applyPlay(playerId: string, cardIds: string[]): void {
    if (!this.game) throw new Error('No game in progress');
    const before = this.game.getFullState().currentCombination;
    const alreadyWon = this.game.getFinishOrder().length > 0;
    this.game.playCards(playerId, cardIds);
    if (this.publicMatch) {
      const state = this.game.getFullState();
      // The engine may already have cleared the trick and returned the lead.
      const played = state.turnHistory.at(-1)?.combination;
      if (before?.highCard.rank === '2' && played && before.type !== played.type &&
          (before.type === 'single' || before.type === 'pair')) {
        this.chops.set(playerId, (this.chops.get(playerId) ?? 0) + before.cards.length);
      }
      if (!alreadyWon && state.finishOrder[0] === playerId) {
        this.biggest = Math.max(0, ...state.activePlayers.map(id => state.hands.get(id)!.length));
      }
    }
  }

  pass(playerId: string): void {
    if (!this.game) throw new Error('No game in progress');
    this.checkDeadline(playerId);
    this.game.pass(playerId);
    this.startTurnClock();
  }

  isGameOver(): boolean {
    return this.game?.getPhase() === 'gameEnd';
  }

  isGameInProgress(): boolean {
    return this.game !== null && this.game.getPhase() === 'playing';
  }

  // Only advance the stored score when dealing again. Reading results is idempotent.
  private dateNightScore(): ClientGameState['dateNight'] {
    const bestOf = this.settings.bestOf;
    if (!bestOf) return;
    const winners = [...this.earlierWinners];
    const winner = this.isGameOver() && !this.interrupted ? this.getFinishOrder()[0] : undefined;
    if (winner) winners.push(winner);
    const champion = winner && winners.filter(id => id === winner).length > bestOf / 2 ? winner : undefined;
    return { bestOf, winners, champion, interrupted: this.interrupted };
  }

  setDateReady(playerId: string, matchId: string, ready: boolean): boolean {
    const score = this.dateNightScore();
    if (!score || !this.isGameOver() || this.game?.matchId !== matchId ||
        !this.hasPlayer(playerId) || typeof ready !== 'boolean') throw new Error('Invalid rematch request');
    if (!this.bothOnline()) throw new Error('Both players must be connected');
    if (!ready) {
      if (this.rematchOffer?.playerId === playerId) this.rematchOffer = undefined;
      return false;
    }
    if (!this.rematchOffer || this.rematchOffer.playerId === playerId) {
      this.rematchOffer = { matchId, playerId };
      return false;
    }

    this.earlierWinners = score.champion ? [] : score.winners;
    this.previousWinner = this.getFinishOrder()[0];
    this.game = null;
    for (const player of this.players.values()) player.isReady = !player.isHost;
    this.startGame();
    return true;
  }

  endGame(requesterId: string): void {
    if (this.publicMatch) throw new Error('Find a new table to play again');
    if (requesterId !== this.hostId) throw new Error('Only the host can request a rematch');
    if (!this.isGameOver()) throw new Error('Game is not over');
    if (this.settings.bestOf && this.players.size === 2) throw new Error('Both players must agree');
    this.earlierWinners = [];
    this.previousWinner = this.settings.bestOf ? undefined : this.getFinishOrder()[0];
    this.game = null;
    // Reset ready states
    for (const player of this.players.values()) {
      player.isReady = false;
    }
  }

  // --- State ---

  getState(): RoomState {
    return {
      code: this.code,
      publicMatch: this.publicMatch,
      rematchOffer: this.rematchOffer,
      hostId: this.hostId,
      players: [...this.players.values()],
      settings: { ...this.settings },
      isGameInProgress: this.isGameInProgress(),
    };
  }

  // --- Private ---

  private startTurnClock(): void {
    clearTimeout(this.turn?.timer);
    this.turn = undefined;
    if (this.publicMatch && this.isGameOver() && !this.records) {
      try {
        this.records = this.onPublicFinish?.(this);
      } catch (error) {
        console.error('Public result could not be saved', error);
      }
    }
    if (!this.game || !this.isGameInProgress()) return;
    const playerId = this.game.getCurrentPlayerId();
    const duration = this.settings.turnTimeoutSeconds * 1000;
    const timer = setTimeout(() => {
      if (this.turn?.timer === timer) this.expireTurn();
    }, duration);
    this.turn = { playerId, deadline: Date.now() + duration, timer };
  }

  private checkDeadline(playerId: string): void {
    if (this.turn?.playerId === playerId && Date.now() >= this.turn.deadline) {
      this.expireTurn();
      throw new Error('Turn expired');
    }
  }

  private expireTurn(): void {
    if (!this.turn || !this.game) return;
    const { playerId } = this.turn;
    // A disconnected player retains their seat through the reconnect grace
    // period. Returning after the deadline resolves the move before input.
    if (!this.players.get(playerId)?.isConnected) return;
    const { currentCombination, myHand } = this.game.getStateForPlayer(playerId);
    if (currentCombination) this.game.pass(playerId);
    else this.applyPlay(playerId, [myHand[0].id]); // Sorted, including a mandatory 3♠.
    this.startTurnClock();
    this.onAutoMove?.(this);
  }

  private clearDisconnectTimer(id: string): void {
    const timer = this.disconnectTimers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.disconnectTimers.delete(id);
    }
  }

  destroy(): void {
    clearTimeout(this.turn?.timer);
    this.turn = undefined;
    for (const timer of this.disconnectTimers.values()) {
      clearTimeout(timer);
    }
    this.disconnectTimers.clear();
  }
}
