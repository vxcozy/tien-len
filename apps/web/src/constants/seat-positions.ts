export interface SeatPosition {
  x: number;
  y: number;
}

// Percentages inside the padded seat area. Start on the left and walk
// clockwise, skipping the local player whose hand is below the table.
const left = { x: 0, y: 50 };
const top = { x: 50, y: 0 };
const right = { x: 100, y: 50 };
const twoAcross = [{ x: 25, y: 0 }, { x: 75, y: 0 }];
const threeAcross = [{ x: 12, y: 0 }, top, { x: 88, y: 0 }];
const lowerLeft = { x: 0, y: 100 };
const lowerRight = { x: 100, y: 100 };

export const OPPONENT_SEATS: Record<number, SeatPosition[]> = {
  2: [top],
  3: twoAcross,
  4: [left, top, right],
  5: [left, ...twoAcross, right],
  6: [left, ...threeAcross, right],
  7: [lowerLeft, left, ...twoAcross, right, lowerRight],
  8: [lowerLeft, left, ...threeAcross, right, lowerRight],
};
