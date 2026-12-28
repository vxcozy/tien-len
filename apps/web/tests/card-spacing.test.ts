import assert from 'node:assert/strict';
import test from 'node:test';
import { OPPONENT_SEATS } from '../src/constants/seat-positions';
import { cardSpacing } from '../src/components/card/card-spacing';

test('a 13-card hand keeps both rotated corners inside a phone with 16px side padding', () => {
  for (const viewport of [320, 375, 390, 430]) {
    const width = viewport - 32;
    const step = cardSpacing(width, 13, 'md', 30);
    const angle = Math.PI / 12;
    const radius = 6 * step + 32 * Math.cos(angle) + 88 * Math.sin(angle);
    assert.ok(radius <= width / 2);
    assert.ok(step > 0);
  }
  assert.equal(cardSpacing(800, 13, 'md', 30), 28);
  assert.equal(cardSpacing(300, 1, 'md', 0), 0);
});


test('the next seat is to your right and play winds counterclockwise for every table size', () => {
  assert.deepEqual(OPPONENT_SEATS[2], [{ x: 50, y: 0 }]);
  for (let players = 3; players <= 8; players++) {
    const seats = OPPONENT_SEATS[players];
    assert.ok(seats[0].x > 50 && seats.at(-1)!.x < 50);
    // Measure from straight down, with screen Y increasing towards the hand.
    const angles = seats.map(({ x, y }) => (Math.atan2(x - 50, y - 50) + 2 * Math.PI) % (2 * Math.PI));
    assert.ok(angles.every((angle, i) => !i || angle > angles[i - 1]));
  }
});

test('opponent names, counts and pass labels fit on the smallest table', () => {
  const width = 320;
  const height = 292;
  for (let players = 2; players <= 8; players++) {
    const seats = OPPONENT_SEATS[players].map(({ x, y }) => ({
      x: 42 + x / 100 * (width - 84),
      y: 43 + y / 100 * (height - 97),
    }));
    assert.equal(seats.length, players - 1);
    for (const [index, seat] of seats.entries()) {
      assert.ok(seat.x >= 40 && seat.x + 40 <= width);
      assert.ok(seat.y >= 43 && seat.y + 54 <= height);
      for (const other of seats.slice(index + 1)) {
        assert.ok(Math.abs(seat.x - other.x) >= 80 || Math.abs(seat.y - other.y) >= 97);
      }
    }
  }
});
