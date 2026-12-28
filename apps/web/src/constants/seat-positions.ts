export interface SeatPosition {
  x: number;
  y: number;
}

// Engine seats are in turn order. From the local hand at the bottom,
// the next player is on the right and play continues counterclockwise.
const left = { x: 0, y: 50 };
const top = { x: 50, y: 0 };
const right = { x: 100, y: 50 };
const twoAcross = [{ x: 75, y: 0 }, { x: 25, y: 0 }];
const threeAcross = [{ x: 88, y: 0 }, top, { x: 12, y: 0 }];
const lowerLeft = { x: 0, y: 100 };
const lowerRight = { x: 100, y: 100 };

export const OPPONENT_SEATS: Record<number, SeatPosition[]> = {
  2: [top],
  3: twoAcross,
  4: [right, top, left],
  5: [right, ...twoAcross, left],
  6: [right, ...threeAcross, left],
  7: [lowerRight, right, ...twoAcross, left, lowerLeft],
  8: [lowerRight, right, ...threeAcross, left, lowerLeft],
};
