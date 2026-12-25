import { afterEach, describe, it, expect, vi } from 'vitest';
import { TienLenGame } from '../game';
import { SimpleAI } from '../ai';
import * as deck from '../deck';

const noInstantWins = {
  dragon: false,
  fourTwos: false,
  sixPairs: false,
  fiveConsecutivePairs: false,
  threeConsecutiveTriples: false,
  twoPlusBombs: false,
};

afterEach(() => {
  vi.restoreAllMocks();
});

function expectTurn(game: TienLenGame, id: string) {
  const state = game.getStateForPlayer(id);
  expect(state.players[state.currentPlayerIndex]).toMatchObject({
    id, isActive: true, hasPassed: false, finishPosition: null,
  });
  expect(game.getCurrentPlayerId()).toBe(id);
  expect(game.isPlayerTurn(id)).toBe(true);
}

describe('TienLenGame', () => {
  function createGame(playerCount = 4) {
    const playerIds = Array.from({ length: playerCount }, (_, i) => `player${i}`);
    const playerNames = new Map(playerIds.map(id => [id, `Player ${id.slice(-1)}`]));
    return new TienLenGame(playerIds, playerNames, {
      instantWins: noInstantWins,
    }, true);
  }

  it('starts a game and deals cards', () => {
    const game = createGame();
    const events = game.start();

    expect(events.some(e => e.type === 'cards_dealt')).toBe(true);
    expect(events.some(e => e.type === 'game_started')).toBe(true);
    expect(game.getPhase()).toBe('playing');
  });

  it('counts only accepted plays for each seat and keeps earlier snapshots stable', () => {
    const hand = ['3s', '3h', '4c', '5d', '6h', '2d'];
    const cards = deck.createDeck();
    vi.spyOn(deck, 'shuffle').mockReturnValueOnce([
      ...cards.filter(card => hand.includes(card.id)),
      ...cards.filter(card => !hand.includes(card.id)),
    ]);
    const game = createGame(2);
    game.start();
    const [leader, other] = ['player0', 'player1'];
    expect(() => game.playCards(leader, ['2d'])).toThrow(/3 of Spades/);
    game.playCards(leader, ['3s', '3h']);
    const afterPair = game.getStateForPlayer(leader);
    game.pass(other);
    game.playCards(leader, ['4c', '5d', '6h']);
    game.pass(other);
    game.playCards(leader, ['2d']);
    expect(afterPair.myPlayStats).toEqual({
      cards: 2, red: 1, black: 1, pairs: 1, groups: 1, straights: 0, twos: 0,
    });
    expect(game.getStateForPlayer(leader).myPlayStats).toEqual({
      cards: 6, red: 4, black: 2, pairs: 1, groups: 2, straights: 1, twos: 1,
    });
    expect(game.getStateForPlayer(other).myPlayStats).toEqual({
      cards: 0, red: 0, black: 0, pairs: 0, groups: 0, straights: 0, twos: 0,
    });
  });

  it('each player gets 13 cards in a 4-player game', () => {
    const game = createGame();
    game.start();

    for (let i = 0; i < 4; i++) {
      const state = game.getStateForPlayer(`player${i}`);
      expect(state.myHand).toHaveLength(13);
    }
  });

  it.each([[2, 13], [3, 13], [5, 10], [6, 8], [7, 7], [8, 6]])(
    'deals an equal hand to each of %i players (%i cards)',
    (count, size) => {
      const game = createGame(count);
      game.start();
      const hands = game.getActivePlayers().map(id => game.getStateForPlayer(id).myHand);
      expect(hands.map(hand => hand.length)).toEqual(Array(count).fill(size));
      expect(new Set(hands.flat().map(card => card.id)).size).toBe(count * size);
    },
  );

  it('plays a two-player game through to a finish with default instant wins enabled', () => {
    // Reproduce a deal where neither player has an instant win.
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const game = new TienLenGame(['a', 'b'], new Map());
    game.start();
    expect(game.getPhase()).toBe('playing');
    const leader = game.getCurrentPlayerId();
    const other = leader === 'a' ? 'b' : 'a';
    const hand = game.getStateForPlayer(leader).myHand;
    expect(hand).toHaveLength(13);
    for (const [index, card] of hand.entries()) {
      expectTurn(game, leader);
      game.playCards(leader, [card.id]);
      if (index < hand.length - 1) {
        expectTurn(game, other);
        game.pass(other);
      }
    }
    expect(game.getPhase()).toBe('gameEnd');
    expect(game.getFinishOrder()).toEqual([leader, other]);
  });

  it('allows a free lead when the 3 of spades was not dealt', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0); // Move 3s to the end of the deck.
    const game = createGame(3);
    game.start();
    for (const id of game.getActivePlayers()) {
      expect(game.getStateForPlayer(id).myHand.map(card => card.id)).not.toContain('3s');
    }
    const id = game.getCurrentPlayerId();
    const state = game.getStateForPlayer(id);
    expect(state.isFirstTurnOfGame).toBe(false);
    game.playCards(id, [state.myHand[0].id]);
    expect(game.isLeading()).toBe(false);
  });

  it('keeps the seat of the 3 of spades holder after an earlier seat wins instantly', () => {
    const cards = deck.createDeck();
    // Give seat a all four twos and move 3s to seat c.
    for (const [i, j] of [[0, 38], [1, 25], [2, 51]]) {
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    vi.spyOn(deck, 'shuffle').mockReturnValueOnce(cards);
    const game = new TienLenGame(['a', 'b', 'c', 'd'], new Map(), {
      instantWins: { ...noInstantWins, fourTwos: true },
    });
    expect(game.start()).toContainEqual(expect.objectContaining({ type: 'instant_win', playerId: 'a' }));
    expect(game.getFinishOrder()).toEqual(['a']);
    expectTurn(game, 'c');
    game.playCards('c', ['3s']);
    expectTurn(game, 'd');
    game.pass('d');
    expectTurn(game, 'b');
  });

  it('player states are properly redacted', () => {
    const game = createGame();
    game.start();

    const state0 = game.getStateForPlayer('player0');
    // Player 0 should see their own hand
    expect(state0.myHand.length).toBeGreaterThan(0);
    // Other players should only show hand size, not actual cards
    for (const p of state0.players) {
      if (p.id !== 'player0') {
        expect(p.handSize).toBe(13);
      }
    }
  });

  it('first player is the one with 3 of spades', () => {
    const game = createGame();
    game.start();

    const currentId = game.getCurrentPlayerId();
    const state = game.getStateForPlayer(currentId);
    const has3s = state.myHand.some(c => c.rank === '3' && c.suit === 'spades');
    expect(has3s).toBe(true);
  });

  it('throws error when wrong player tries to play', () => {
    const game = createGame();
    game.start();

    const currentId = game.getCurrentPlayerId();
    const otherId = currentId === 'player0' ? 'player1' : 'player0';
    const otherState = game.getStateForPlayer(otherId);

    expect(() => {
      game.playCards(otherId, [otherState.myHand[0].id]);
    }).toThrow('Not your turn');
  });

  it('allows valid first play including 3 of spades', () => {
    const game = createGame();
    game.start();

    const currentId = game.getCurrentPlayerId();
    const state = game.getStateForPlayer(currentId);
    const threeOfSpades = state.myHand.find(c => c.rank === '3' && c.suit === 'spades');

    expect(threeOfSpades).toBeDefined();

    const events = game.playCards(currentId, [threeOfSpades!.id]);
    expect(events.some(e => e.type === 'cards_played')).toBe(true);
  });

  it('rejects first play without 3 of spades', () => {
    const game = createGame();
    game.start();

    const currentId = game.getCurrentPlayerId();
    const state = game.getStateForPlayer(currentId);
    const nonThreeOfSpades = state.myHand.find(
      c => !(c.rank === '3' && c.suit === 'spades'),
    );

    expect(() => {
      game.playCards(currentId, [nonThreeOfSpades!.id]);
    }).toThrow('3 of Spades');
  });

  it('cannot pass when leading', () => {
    const game = createGame();
    game.start();

    const currentId = game.getCurrentPlayerId();

    // Play 3 of spades first
    const state = game.getStateForPlayer(currentId);
    const threeOfSpades = state.myHand.find(c => c.rank === '3' && c.suit === 'spades')!;
    game.playCards(currentId, [threeOfSpades.id]);

    // Next player passes
    const nextId = game.getCurrentPlayerId();
    game.pass(nextId);

    // Next player passes
    const nextId2 = game.getCurrentPlayerId();
    game.pass(nextId2);

    // Next player passes
    const nextId3 = game.getCurrentPlayerId();
    game.pass(nextId3);

    // Now the round should be over and first player leads again
    // They cannot pass when leading
    const leaderId = game.getCurrentPlayerId();
    expect(() => {
      game.pass(leaderId);
    }).toThrow('Cannot pass when leading');
  });

  it('round ends when all other players pass', () => {
    const game = createGame();
    game.start();

    const currentId = game.getCurrentPlayerId();
    const state = game.getStateForPlayer(currentId);
    const threeOfSpades = state.myHand.find(c => c.rank === '3' && c.suit === 'spades')!;

    const playEvents = game.playCards(currentId, [threeOfSpades.id]);

    // All other players pass
    for (let i = 0; i < 3; i++) {
      const nextId = game.getCurrentPlayerId();
      const events = game.pass(nextId);
      if (i === 2) {
        // Last pass should trigger round_won
        expect(events.some(e => e.type === 'round_won')).toBe(true);
      }
    }

    // Table should be cleared - the round winner leads
    expect(game.isLeading()).toBe(true);
  });

  it('passing locks you out of the round', () => {
    const game = createGame();
    game.start();

    const p1 = game.getCurrentPlayerId();
    const state1 = game.getStateForPlayer(p1);
    const threeOfSpades = state1.myHand.find(c => c.rank === '3' && c.suit === 'spades')!;
    game.playCards(p1, [threeOfSpades.id]);

    // p2 passes
    const p2 = game.getCurrentPlayerId();
    game.pass(p2);

    // p3 beats the play (find a card higher than 3s)
    const p3 = game.getCurrentPlayerId();
    const state3 = game.getStateForPlayer(p3);
    const higherCard = state3.myHand.find(c => c.rank !== '3' && c.rank !== '2');
    if (higherCard) {
      try {
        game.playCards(p3, [higherCard.id]);
        // If p3 played successfully, p4 should be next (p2 was skipped because they passed)
        // Actually p4 is next in normal order. But then p1, then skip p2 (locked out), then p3
        const gameState = game.getStateForPlayer(p2);
        expect(gameState.passedPlayerIds).toContain(p2);
      } catch {
        // p3's card didn't beat - that's fine, the important thing is p2 is in passedPlayerIds
        const gameState = game.getStateForPlayer(p2);
        expect(gameState.passedPlayerIds).toContain(p2);
      }
    }
  });

  it('includes lockedPlayerIds in client state', () => {
    const game = createGame();
    game.start();

    const state = game.getStateForPlayer('player0');
    expect(state.lockedPlayerIds).toBeDefined();
    expect(Array.isArray(state.lockedPlayerIds)).toBe(true);
  });
});

describe('Seat order', () => {
  function rematch() {
    const game = new TienLenGame(['a', 'b', 'c', 'd'], new Map(), {
      instantWins: noInstantWins,
    }, false);
    // One suit per seat. The previous winner is seated first.
    vi.spyOn(deck, 'shuffle').mockReturnValueOnce(deck.createDeck());
    game.start();
    return game;
  }

  function finishFirstSeat() {
    const game = rematch();
    expectTurn(game, 'a');
    const hand = game.getStateForPlayer('a').myHand;
    for (const card of hand.slice(1)) {
      game.playCards('a', [card.id]);
      for (const id of ['b', 'c', 'd']) game.pass(id);
    }
    const events = game.playCards('a', ['3s']);
    expect(events).toContainEqual({ type: 'turn_changed', playerId: 'b' });
    expectTurn(game, 'b');
    game.pass('b');
    expectTurn(game, 'c');
    game.pass('c');
    expectTurn(game, 'd');
    expect(game.isLeading()).toBe(false);
    return game;
  }

  it('lets the last responder beat a finisher and lead the next round', () => {
    const game = finishFirstSeat();
    expect(() => game.pass('b')).toThrow('Not your turn');
    expect(() => game.pass('a')).toThrow('Not your turn');
    const events = game.playCards('d', ['3h']);
    expect(events).toContainEqual({ type: 'round_won', playerId: 'd' });
    expect(game.isLeading()).toBe(true);
    expectTurn(game, 'd');
    game.playCards('d', ['4h']);
    expectTurn(game, 'b');
  });

  it('passes the lead to the next active seat when nobody beats the finisher', () => {
    const game = finishFirstSeat();
    expect(game.pass('d')).toContainEqual({ type: 'round_won', playerId: 'a' });
    expect(game.isLeading()).toBe(true);
    expectTurn(game, 'b');
    game.forfeit('a');
    game.forfeit('b');
    expectTurn(game, 'c');
    game.forfeit('d');
    expect(game.getPhase()).toBe('gameEnd');
    expect(game.getFinishOrder()).toEqual(['a', 'c', 'd', 'b']);
  });

  it('skips a forfeiting opener and releases the 3 of spades requirement', () => {
    const game = new TienLenGame(['a', 'b', 'c', 'd'], new Map(), { instantWins: noInstantWins });
    game.start();
    const opener = game.getCurrentPlayerId();
    const { players, currentPlayerIndex } = game.getStateForPlayer(opener);
    game.forfeit(opener);
    const next = players[(currentPlayerIndex + 1) % players.length].id;
    expectTurn(game, next);
    expect(game.getStateForPlayer(next).isFirstTurnOfGame).toBe(false);
    game.playCards(next, [game.getStateForPlayer(next).myHand[0].id]);
    expect(game.getActivePlayers()).not.toContain(opener);
  });

  it('keeps the current responder when earlier seats forfeit and clears passed seats', () => {
    const game = rematch();
    game.playCards('a', ['3s']);
    game.pass('b');
    game.forfeit('b');
    game.forfeit('b');
    expect(() => game.pass('b')).toThrow('Not your turn');
    expect(game.getStateForPlayer('c').passedPlayerIds).toEqual([]);
    expectTurn(game, 'c');
    game.forfeit('a');
    expectTurn(game, 'c');
    expect(game.isLeading()).toBe(false);
    game.playCards('c', ['3d']);
    expectTurn(game, 'd');
    game.forfeit('d');
    expect(game.getPhase()).toBe('gameEnd');
    expect(game.getFinishOrder()).toEqual(['c', 'd', 'a', 'b']);
  });

  it('resets the round when the last responder forfeits', () => {
    const game = rematch();
    game.playCards('a', ['3s']);
    game.pass('b');
    game.pass('c');
    game.forfeit('d');
    expect(game.isLeading()).toBe(true);
    expectTurn(game, 'a');
    game.playCards('a', ['4s']);
    expectTurn(game, 'b');
  });
});

describe('Full game simulation with AI', () => {
  it.each([2, 4, 8])('completes a %i-player game', (count) => {
    const playerIds = Array.from({ length: count }, (_, i) => `p${i}`);
    const playerNames = new Map(playerIds.map(id => [id, id]));
    const game = new TienLenGame(playerIds, playerNames, {
      instantWins: noInstantWins,
    }, true);
    const ai = new SimpleAI();

    game.start();

    let turnCount = 0;
    const maxTurns = 500;

    while (game.getPhase() === 'playing' && turnCount < maxTurns) {
      const currentId = game.getCurrentPlayerId();
      expectTurn(game, currentId);
      const state = game.getStateForPlayer(currentId);
      expect(state.myHand.length).toBeGreaterThan(0);

      const isFirstPlay = state.isFirstTurnOfGame;
      const currentCombo = state.currentCombination;

      const play = ai.selectPlay(state.myHand, currentCombo, isFirstPlay);

      if (play === null) {
        expect(currentCombo).not.toBeNull();
        game.pass(currentId);
      } else {
        game.playCards(currentId, play);
      }

      turnCount++;
    }

    expect(game.getPhase()).toBe('gameEnd');
    expect(game.getFinishOrder()).toHaveLength(count);
    expect(game.getFinishOrder().sort()).toEqual(playerIds);
    expect(turnCount).toBeGreaterThan(0);
    expect(turnCount).toBeLessThan(maxTurns);
  });
});
