// A local linear congruential generator keeps each decorative layout repeatable
// across renders without changing the randomness used to deal the cards.
export function sceneRandom(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

export function particlePositions(count: number, seed: number, width: number, height: number, depth: number, z = 0) {
  const random = sceneRandom(seed);
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] = (random() - 0.5) * width;
    positions[i + 1] = (random() - 0.5) * height;
    positions[i + 2] = (random() - 0.5) * depth + z;
  }
  return positions;
}
