import { createDeck, detectCombination, findCardsInHand, SimpleAI } from '@tienlen/engine';
import type { ClientGameState } from '@tienlen/shared';

type Position = Pick<ClientGameState, 'myHand' | 'currentCombination' | 'isFirstTurnOfGame'>;

interface Lesson extends Position {
  title: string;
  rival: string;
  prompt: string;
  clue: string;
  reason: string;
  hint: string[] | null;
}

const deck = createDeck();
const coach = new SimpleAI();

// Each position is a single decision. Use Solo's move finder for hints, including
// the decision to pass, and accept any legal play the player finds.
function position(hand: string[], table: string[] = []) {
  const myHand = findCardsInHand(deck, hand)!;
  const currentCombination = detectCombination(findCardsInHand(deck, table)!);
  const isFirstTurnOfGame = table.length === 0;
  return {
    myHand, currentCombination, isFirstTurnOfGame,
    hint: coach.selectPlay(myHand, currentCombination, isFirstTurnOfGame),
  };
}

export const lessons: Lesson[] = [
  {
    title: 'The first play', rival: 'Minh',
    prompt: 'You have the 3♠. Tap it to start the game.',
    clue: 'Play the 3♠ alone or pair it with the other 3.',
    reason: 'Your opening play includes the 3♠. A single or a pair works here.',
    ...position(['3s', '3h', '5d', 'Qc']),
  },
  {
    title: 'Suit order', rival: 'Linh',
    prompt: 'I played the 8♦. Which 8 beats it?',
    clue: 'Suits break ties. From low to high they go ♠, ♣, ♦, ♥.',
    reason: 'Both cards are 8s, so suit decides it. Hearts beat diamonds.',
    ...position(['4s', '6c', '8s', '8h'], ['8d']),
  },
  {
    title: 'Pairs', rival: 'Duc',
    prompt: 'Beat my pair of 7s with a higher pair.',
    clue: 'Pick two cards of the same rank above 7.',
    reason: 'A pair of 8s beats a pair of 7s. Even a single ace can’t beat a pair.',
    ...position(['5s', '5h', '8c', '8d', 'As'], ['7s', '7h']),
  },
  {
    title: 'Straights', rival: 'Mai',
    prompt: 'Find a higher three-card straight. Try swiping across the cards.',
    clue: 'Choose three ranks in a row. A straight can end at ace, never 2.',
    reason: 'Q, K, A matches my straight’s length and ends higher. Suits can mix.',
    ...position(['9h', 'Qd', 'Ks', 'Ah', '2c'], ['8h', '9c', '10d']),
  },
  {
    title: 'When to pass', rival: 'Hoa',
    prompt: 'Can you beat my aces, or should you pass?',
    clue: 'Your kings are lower and the 2 has no partner. Tap Pass.',
    reason: 'You had no higher pair. Passing sits you out until the table clears.',
    ...position(['Kd', 'Kh', '2c'], ['Ac', 'Ad']),
  },
  {
    title: 'Bombs', rival: 'Tuan',
    prompt: 'I played the highest single. Can you beat it with three pairs in a row?',
    clue: 'Select both 5s, both 6s and both 7s together.',
    reason: 'Three consecutive pairs beat a single 2. Four of a kind can do it too.',
    ...position(['5s', '5d', '6c', '6h', '7s', '7h'], ['2h']),
  },
];
