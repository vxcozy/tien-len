import type { Card } from './card';

export type GamePhase = 'waiting' | 'dealing' | 'playing' | 'roundEnd' | 'gameEnd';

export type CombinationType =
  | 'single'
  | 'pair'
  | 'triple'
  | 'sequence'
  | 'quad'
  | 'threePairBomb'
  | 'fourPairBomb';

export interface Combination {
  type: CombinationType;
  cards: Card[];
  /** The card that determines beating power (highest rank, then suit) */
  highCard: Card;
  /** For sequences: number of individual ranks. For bombs: number of pairs */
  length?: number;
}

export interface PlayerState {
  id: string;
  name: string;
  handSize: number;
  isActive: boolean;
  hasPassed: boolean;
  finishPosition: number | null;
  isLocked: boolean;
}

export interface PrivatePlayerState extends PlayerState {
  hand: Card[];
}

export interface TurnHistoryEntry {
  playerId: string;
  playerName: string;
  action: 'play' | 'pass';
  combination?: Combination;
  timestamp: number;
}

export const stakes = [0, 25, 100] as const;
export type Stake = typeof stakes[number];

export interface GameSettings {
  /** A nonzero entry is only available through public matchmaking. */
  stake?: Stake;
  maxPlayers: number;
  /** A Moonlit Harbor invitation with two fixed seats. */
  tableForTwo?: boolean;
  /** A Table for Two series. Omit for a single hand. */
  bestOf?: 3 | 5;
  instantWins: {
    dragon: boolean;
    fourTwos: boolean;
    sixPairs: boolean;
    fiveConsecutivePairs: boolean;
    threeConsecutiveTriples: boolean;
    twoPlusBombs: boolean;
  };
  turnTimeoutSeconds: number;
  /** true = winner of previous game leads; false = 3-of-spades holder leads every game */
  winnerLeads: boolean;
}

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  maxPlayers: 8,
  instantWins: {
    dragon: true,
    fourTwos: true,
    sixPairs: true,
    fiveConsecutivePairs: true,
    threeConsecutiveTriples: true,
    twoPlusBombs: true,
  },
  turnTimeoutSeconds: 30,
  winnerLeads: true,
};

/** Counts from accepted plays over the whole deal, including turns outside the log window. */
export interface PlayStats {
  cards: number;
  red: number;
  black: number;
  twos: number;
  groups: number;
  pairs: number;
  straights: number;
}

/** Public tables only. Returned to the owner, never the other seats. */
export interface PlayerRecord {
  gold: number;
  canClaim: boolean;
  goldChange?: number;
  season: {
    month: string;
    points: number;
    place?: number;
    change?: number;
    pastBest?: number;
  };
  nickname: string;
  games: number;
  wins: number;
  streak: number;
  best: number;
  chops: number;
  biggest: number;
}

/** Game state visible to a specific player (redacted view) */
export interface ClientGameState {
  publicRecord?: PlayerRecord;
  /** Completed heart exchanges in this Table for Two hand or series, at results only. */
  pairedHearts?: number;
  dateNight?: {
    bestOf: 3 | 5;
    /** One player ID per completed hand, in deal order. */
    winners: string[];
    champion?: string;
    interrupted: boolean;
  };
  /** Stable across private snapshots and reconnects, unique per deal. */
  matchId?: string;
  /** Unix milliseconds when the deal ended, including instant wins with no turn log. */
  finishedAt?: number;
  phase: GamePhase;
  /** Unix time in milliseconds. Solo games have no deadline. */
  turnDeadline?: number;
  players: PlayerState[];
  myHand: Card[];
  myPlayStats?: PlayStats;
  myPlayerId: string;
  /** Seat in the full players array, including inactive players. */
  currentPlayerIndex: number;
  currentCombination: Combination | null;
  lastPlayedBy: string | null;
  passedPlayerIds: string[];
  isFirstGame: boolean;
  isFirstTurnOfGame: boolean;
  turnHistory: TurnHistoryEntry[];
  finishOrder: string[];
  settings: GameSettings;
  lockedPlayerIds: string[];
}

/** Full internal game state (server only - never sent to clients) */
export interface InternalGameState {
  phase: GamePhase;
  playerIds: string[];
  playerNames: Map<string, string>;
  hands: Map<string, Card[]>;
  /** Seat in playerIds. Removing an active player never renumbers seats. */
  currentPlayerIndex: number;
  currentCombination: Combination | null;
  lastPlayedBy: string | null;
  passedPlayerIds: Set<string>;
  isFirstGame: boolean;
  isFirstTurnOfGame: boolean;
  turnHistory: TurnHistoryEntry[];
  finishOrder: string[];
  activePlayers: string[];
  settings: GameSettings;
  cardsPlayedByPlayer: Map<string, number>;
  lockedPlayerIds: Set<string>;
}

export type GameEventType =
  | 'game_started'
  | 'cards_dealt'
  | 'cards_played'
  | 'player_passed'
  | 'round_won'
  | 'player_finished'
  | 'game_over'
  | 'instant_win'
  | 'turn_changed';

export interface GameEvent {
  type: GameEventType;
  playerId?: string;
  data?: Record<string, unknown>;
}

export type InstantWinType =
  | 'dragon'
  | 'fourTwos'
  | 'sixPairs'
  | 'fiveConsecutivePairs'
  | 'threeConsecutiveTriples'
  | 'twoPlusBombs';
