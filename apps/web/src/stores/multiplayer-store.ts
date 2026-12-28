'use client';

import { create } from 'zustand';
import type { Socket } from 'socket.io-client';
import type { Stake, RoomState, ClientGameState, Combination } from '@tienlen/shared';
import { detectCombination } from '@tienlen/engine';
import { createSocket } from '../lib/socket';
import { canPlayCards, orderHand, toggleCards } from './hand';
import { clearAuth, getOrCreateToken } from '../lib/auth';

interface ChatMessage {
  playerId: string;
  playerName: string;
  message: string;
  timestamp: number;
}

interface MultiplayerStore {
  // Connection state
  socket: Socket | null;
  isConnected: boolean;
  authToken: string | null;
  userId: string | null;
  userName: string | null;

  // Room state
  roomState: RoomState | null;
  roomCode: string | null;

  // Game state
  gameState: ClientGameState | null;
  descending: boolean;
  selectedCardIds: Set<string>;

  // Chat
  chatMessages: ChatMessage[];

  // Errors
  error: string | null;

  // Actions - Auth
  connect: (name?: string) => Promise<boolean>;
  disconnect: () => void;
  waiting: number;
  findMatch: (name: string, stake?: Stake) => Promise<void>;
  cancelMatch: () => Promise<void>;
  enterRoomPage: (code?: string) => () => void;

  // Actions - Room
  createRoom: () => Promise<string | null>;
  enterTableForTwo: (inviteCode?: string, name?: string, bestOf?: 3 | 5) => Promise<string | null>;
  joinRoom: (code: string) => Promise<boolean>;
  leaveRoom: () => void;
  toggleReady: () => Promise<void>;
  startGame: () => Promise<void>;
  requestRematch: () => void;

  // Actions - Game
  toggleCard: (cardId: string) => void;
  toggleCards: (ids: string[]) => void;
  clearSelection: () => void;
  sortMyHand: () => void;
  playSelected: () => void;
  pass: () => void;

  // Actions - Chat
  sendChat: (message: string) => void;

  // Derived
  isMyTurn: () => boolean;
  canPlaySelection: () => boolean;
  canPass: () => boolean;
  getSelectedCombination: () => Combination | null;

  // Errors
  clearError: () => void;
}

const TIMEOUT = 8000;

function emptyRoom() {
  return {
    waiting: 0,
    roomState: null,
    roomCode: null,
    gameState: null,
    descending: false,
    selectedCardIds: new Set<string>(),
    chatMessages: [],
  };
}

type Reply = { error?: string; room?: RoomState; success?: boolean };

export function createMultiplayerStore(authenticate = getOrCreateToken, openSocket = createSocket) {
  return create<MultiplayerStore>((set, get, api) => {
    let connecting: Promise<boolean> | null = null;
    let finishConnect: ((connected: boolean) => void) | undefined;
    let pendingInvite = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let revision = 0;
    let entering = false;
    let restoring = false;
    let activePage: symbol | null = null;

    function reset(error: string | null = null) {
      revision++;
      entering = restoring = false;
      clearTimeout(timer);
      finishConnect?.(false);
      const { socket } = get();
      if (socket) {
        socket.io.off('reconnect_failed', failed);
        socket.removeAllListeners();
        socket.disconnect();
      }
      set({ ...emptyRoom(), socket: null, isConnected: false, authToken: null, userId: null, userName: null, error });
    }

    function failed() {
      reset('Could not reconnect. Return to the lobby and try again.');
    }

    function bind(socket: Socket, userId: string) {
      let previousSocketId: string | undefined;
      socket.on('connect', () => {
        const { roomCode, gameState } = get();
        if (previousSocketId && !roomCode) {
          // Search stops locally on transport loss. Release the same tab's
          // old ticket before the player can search at a different table.
          socket.emit('quick_cancel', { previousSocketId }, () => {});
        }
        previousSocketId = socket.id;
        clearTimeout(timer);
        finishConnect?.(true);
        if (roomCode && gameState) {
          // The server restores an active seat and sends a private snapshot.
          // Never submit an action against the pre-disconnect snapshot.
          restoring = true;
          timer = setTimeout(failed, TIMEOUT);
          return;
        }
        // An explicit invite replaces the automatic waiting-room join.
        // Capture this before notifying the waiting subscriber.
        const rejoin = roomCode && !pendingInvite;
        set({ ...emptyRoom(), isConnected: true, error: null });
        if (rejoin) void get().joinRoom(roomCode);
      });

      socket.on('disconnect', () => {
        if (!socket.active) return failed();
        revision++;
        entering = restoring = false;
        clearTimeout(timer);
        if (pendingInvite) timer = setTimeout(failed, TIMEOUT * 2);
        set({ waiting: 0, isConnected: false, selectedCardIds: new Set(), error: 'Connection lost. Reconnecting…' });
      });

      socket.on('connect_error', (err: Error) => {
        // A rotated signing key can invalidate a cached session before it expires.
        if (err.message === 'Invalid or expired token') clearAuth();
        const error = /websocket|xhr|transport/i.test(err.message)
          ? 'Could not reach the game server. Check your connection and try again.'
          : err.message || 'Could not connect to the game server.';
        if (connecting || !socket.active) reset(error);
        else set({ error: 'Could not reach the game server. Reconnecting…' });
      });
      socket.io.on('reconnect_failed', failed);

      socket.on('quick_waiting', (waiting: number) => set({ waiting }));
      socket.on('quick_failed', (error: string) => set({ waiting: 0, error }));
      socket.on('room_updated', (room: RoomState) => {
        if (!room.players.some(player => player.id === userId)) return;
        if (get().roomCode && room.code !== get().roomCode) return;
        if (restoring && !room.isGameInProgress) {
          // A rematch can have started while this client was offline. The server
          // sends any final private snapshot before the reconnect room update.
          clearTimeout(timer);
          restoring = false;
          set({ ...emptyRoom(), isConnected: true, error: null });
        }
        // An ordinary room update can follow the final move. Keep the results.
        set({ waiting: 0, roomState: room, roomCode: room.code });
      });
      socket.on('room_closed', () => {
        // Switching rooms closes the old one before the new join is acknowledged.
        if (entering && get().roomCode) set(emptyRoom());
        else reset('This room has closed.');
      });
      socket.on('player_kicked', ({ playerId }: { playerId: string }) => {
        if (playerId === userId) reset('You were kicked from the room.');
      });
      socket.on('rematch_started', (room: RoomState) => {
        if (room.code !== get().roomCode || entering) return;
        revision++;
        clearTimeout(timer);
        restoring = false;
        set({
          roomState: room, gameState: null, selectedCardIds: new Set(),
          descending: false, error: null, isConnected: true,
        });
      });

      function updateGame(state: ClientGameState) {
        if (state.myPlayerId !== userId) return;
        if (restoring) {
          clearTimeout(timer);
          restoring = false;
        }
        set({
          gameState: orderHand(state, get().descending),
          selectedCardIds: new Set(), isConnected: true, error: null,
        });
      }
      socket.on('game_started', updateGame);
      socket.on('game_state_updated', (state: ClientGameState) => {
        // During a fresh connection the private snapshot can precede room_updated.
        if (get().roomCode && !get().gameState && !restoring && !get().roomState?.isGameInProgress) return;
        updateGame(state);
      });
      socket.on('chat_message', (msg: ChatMessage) => {
        set(state => ({ chatMessages: [...state.chatMessages.slice(-49), msg] }));
      });
      socket.on('error', (error: { message: string }) => set({ error: error.message }));
    }

    function connect(name?: string): Promise<boolean> {
      if (connecting) return connecting;
      if (get().socket) {
        if (!name?.trim() || get().userName === name.trim()) {
          if (!get().isConnected) set({ error: 'Reconnecting to the game server…' });
          return Promise.resolve(get().isConnected);
        }
        reset();
      }

      const attempt = revision;
      connecting = new Promise(resolve => {
        finishConnect = ok => {
          clearTimeout(timer);
          finishConnect = undefined;
          connecting = null;
          resolve(ok);
        };
      });
      timer = setTimeout(() => reset('Connection timed out. Please try again.'), TIMEOUT * 2);
      authenticate(name).then(auth => {
        if (attempt !== revision) return;
        const socket = openSocket(auth.token);
        bind(socket, auth.userId);
        set({ socket, authToken: auth.token, userId: auth.userId, userName: auth.name });
        socket.connect();
      }).catch((err: unknown) => {
        if (attempt === revision) reset(err instanceof Error ? err.message : 'Could not connect.');
      });
      return connecting;
    }

    function waitForInviteReconnect(): Promise<boolean> {
      pendingInvite = true;
      // The socket's connect handler replaces this deadline with a full
      // snapshot window. Joining during restoration must keep its deadline.
      if (!restoring) timer = setTimeout(failed, TIMEOUT * 2);
      return new Promise(resolve => {
        // During a game, transport recovery precedes the private snapshot.
        // Wait for the store to be ready or for reset() to remove the socket.
        const unsubscribe = api.subscribe(({ socket, isConnected }) => {
          if (socket && !isConnected) return;
          unsubscribe();
          clearTimeout(timer);
          pendingInvite = false;
          resolve(isConnected);
        });
      });
    }

    async function request(event: string, data: object = {}): Promise<Reply | null> {
      const { socket, isConnected } = get();
      if (!socket?.connected || !isConnected) return null;
      const attempt = revision;
      set({ error: null });
      let reply: Reply;
      try {
        reply = await socket.timeout(TIMEOUT).emitWithAck(event, data);
      } catch {
        reply = { error: 'The server did not respond. Please try again.' };
      }
      if (attempt !== revision) return null;
      // Date Night deals directly without a lobby reset. A late vote or
      // cancellation belongs to the results screen that sent it.
      if (event === 'date_ready' && 'matchId' in data && data.matchId !== get().gameState?.matchId) return null;
      if (reply?.error || !reply) {
        set({ error: reply?.error || 'Invalid response from the server.' });
        return null;
      }
      return reply;
    }

    async function enter(code?: string, tableForTwo = false, displayName?: string, bestOf?: 3 | 5) {
      const { userName, roomCode } = get();
      if (entering || !get().isConnected) return null;
      // An explicit invitation can rename a seat already restored by the socket.
      if (code && roomCode === code && !tableForTwo) return roomCode;
      entering = true;
      const attempt = ++revision;
      const playerName = code && tableForTwo ? displayName : userName;
      const reply = code
        ? await request('join_room', { code, playerName, ...(tableForTwo && { tableForTwo }) })
        : await request('create_room', { playerName, ...(tableForTwo && { settings: { tableForTwo, maxPlayers: 2, bestOf } }) });
      if (attempt !== revision) return null;
      entering = false;
      if (!reply) return null;
      if (!reply.room || (code && reply.room.code !== code)) {
        set({ error: 'The server returned an invalid room.' });
        return null;
      }
      const room = reply.room;
      if (room.code !== get().roomCode) set(emptyRoom());
      set({ roomState: room, roomCode: room.code });
      return room.code;
    }

    async function queue(name?: string, stake: Stake = 0) {
      if (entering || !get().isConnected) return;
      entering = true;
      const attempt = ++revision;
      const reply = name === undefined ? await request('quick_cancel') : await request('quick_join', { name, stake });
      if (attempt !== revision) return;
      entering = false;
      if (!reply && !get().roomState && !get().waiting) {
        // A lost acknowledgement must never leave an invisible queue ticket.
        get().socket?.emit('quick_cancel', {}, () => {});
      }
      if (reply && name === undefined) set({ waiting: 0 });
    }

    return {
      ...emptyRoom(),
      socket: null,
      isConnected: false,
      authToken: null,
      userId: null,
      userName: null,
      error: null,
      connect,
      disconnect: () => reset(),
      findMatch: (name, stake) => queue(name, stake),
      cancelMatch: () => queue(),
      enterRoomPage: code => {
        const page = Symbol(code);
        activePage = page;
        void connect().then(ok => {
          if (ok && code && activePage === page && get().roomCode !== code.toUpperCase()) {
            void get().joinRoom(code);
          }
        });
        return () => {
          if (activePage !== page) return;
          activePage = null;
          // React can immediately remount the room in Strict Mode. Only an actual
          // departure should disconnect the socket and start the server grace period.
          queueMicrotask(() => {
            if (!activePage && (get().socket || connecting)) reset();
          });
        };
      },
      createRoom: () => enter(),
      enterTableForTwo: async (code, name, bestOf) => {
        if (pendingInvite) return null;
        const displayName = name?.trim() || undefined;
        // A reservation belongs to the signed session. An invite name applies
        // only to the seat, so it must never trigger a new login on return.
        const connected = code && get().socket && !get().isConnected && !connecting
          ? await waitForInviteReconnect()
          : await connect(code ? undefined : displayName);
        if (!connected) return null;
        return enter(code, true, displayName, bestOf);
      },
      joinRoom: async code => !!(await enter(code.toUpperCase())),
      leaveRoom: () => {
        const { socket } = get();
        if (socket?.connected) socket.emit('leave_room', {});
        reset();
      },
      toggleReady: async () => {
        if (get().roomState && !get().gameState) await request('toggle_ready');
      },
      startGame: async () => {
        if (get().roomState && !get().gameState) await request('start_game');
      },
      requestRematch: () => {
        const { gameState, roomState, userId } = get();
        if (gameState?.phase !== 'gameEnd' || !roomState) return;
        if (gameState.dateNight && roomState.players.length === 2) {
          if (!roomState.players.every(player => player.isConnected)) return;
          const { matchId } = gameState;
          const offer = roomState.rematchOffer;
          const waiting = offer && offer.matchId === matchId && offer.playerId === userId;
          void request('date_ready', { matchId, ready: !waiting });
        } else {
          void request('request_rematch');
        }
      },
      toggleCard: id => get().toggleCards([id]),
      toggleCards: ids => {
        const { gameState, selectedCardIds, isMyTurn } = get();
        if (!gameState || !isMyTurn()) return;
        const next = toggleCards(gameState, selectedCardIds, ids);
        if (next !== selectedCardIds) set({ selectedCardIds: next });
      },
      clearSelection: () => set({ selectedCardIds: new Set() }),
      sortMyHand: () => {
        const { gameState, descending } = get();
        if (gameState?.phase !== 'playing') return;
        set({ descending: !descending, gameState: orderHand(gameState, !descending) });
      },
      playSelected: () => {
        if (get().canPlaySelection()) void request('play_cards', { cardIds: [...get().selectedCardIds] });
      },
      pass: () => {
        if (get().canPass()) void request('pass');
      },
      sendChat: message => {
        if (get().roomState) void request('chat_message', { message });
      },
      isMyTurn: () => {
        const { gameState, userId, isConnected } = get();
        if (!isConnected || gameState?.phase !== 'playing' || !userId) return false;
        return gameState.players[gameState.currentPlayerIndex]?.id === userId;
      },
      canPlaySelection: () => {
        const { gameState, selectedCardIds } = get();
        return !!gameState && get().isMyTurn() && canPlayCards(gameState, selectedCardIds);
      },
      canPass: () => get().isMyTurn() && !!get().gameState?.currentCombination,
      getSelectedCombination: () => {
        const { gameState, selectedCardIds } = get();
        if (!gameState) return null;
        const cards = gameState.myHand.filter(c => selectedCardIds.has(c.id));
        return cards.length ? detectCombination(cards) : null;
      },
      clearError: () => set({ error: null }),
    };
  });
}

export const useMultiplayerStore = createMultiplayerStore();
