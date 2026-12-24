import { TienLenGame } from '@tienlen/engine';
import type { GameSettings, ClientGameState, RoomState, RoomPlayer } from '@tienlen/shared';
import { DEFAULT_GAME_SETTINGS, RECONNECT_TIMEOUT_MS } from '@tienlen/shared';

type SettingsUpdate = Partial<Omit<GameSettings, 'instantWins'>> & {
  instantWins?: Partial<GameSettings['instantWins']>;
};

export class Room {
  readonly code: string;
  hostId: string;
  readonly createdAt: number;

  private players: Map<string, RoomPlayer> = new Map();
  private game: TienLenGame | null = null;
  private settings: GameSettings;
  private previousWinner?: string;
  private disconnectTimers: Map<string, NodeJS.Timeout> = new Map();

  constructor(code: string, hostId: string, hostName: string) {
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
    this.game?.forfeit(id);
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
    const timer = setTimeout(onTimeout, RECONNECT_TIMEOUT_MS);
    this.disconnectTimers.set(id, timer);
  }

  markReconnected(id: string): boolean {
    const player = this.players.get(id);
    if (!player) return false;

    player.isConnected = true;
    this.clearDisconnectTimer(id);
    return true;
  }

  setReady(id: string, ready: boolean): void {
    const player = this.players.get(id);
    if (player) player.isReady = ready;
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

  startGame(): void {
    if (!this.canStart()) throw new Error('Cannot start game');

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
    this.game.start();
  }

  getGameStateForPlayer(playerId: string): ClientGameState | null {
    if (!this.hasPlayer(playerId)) return null;
    return this.game?.getStateForPlayer(playerId) ?? null;
  }

  getFinishOrder(): string[] {
    return this.game?.getFinishOrder() ?? [];
  }

  playCards(playerId: string, cardIds: string[]): void {
    if (!this.game) throw new Error('No game in progress');
    this.game.playCards(playerId, cardIds);
  }

  pass(playerId: string): void {
    if (!this.game) throw new Error('No game in progress');
    this.game.pass(playerId);
  }

  isGameOver(): boolean {
    return this.game?.getPhase() === 'gameEnd';
  }

  isGameInProgress(): boolean {
    return this.game !== null && this.game.getPhase() === 'playing';
  }

  endGame(requesterId: string): void {
    if (requesterId !== this.hostId) throw new Error('Only the host can request a rematch');
    if (!this.isGameOver()) throw new Error('Game is not over');
    this.previousWinner = this.getFinishOrder()[0];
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
      hostId: this.hostId,
      players: [...this.players.values()],
      settings: { ...this.settings },
      isGameInProgress: this.isGameInProgress(),
    };
  }

  // --- Private ---

  private clearDisconnectTimer(id: string): void {
    const timer = this.disconnectTimers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.disconnectTimers.delete(id);
    }
  }

  destroy(): void {
    for (const timer of this.disconnectTimers.values()) {
      clearTimeout(timer);
    }
    this.disconnectTimers.clear();
  }
}
