export const divisions = [
  { points: 0, name: 'Bronze' }, { points: 60, name: 'Silver' }, { points: 150, name: 'Gold' },
  { points: 300, name: 'Jade' }, { points: 600, name: 'Dragon' },
] as const;

export function divisionFor(points: number) {
  return divisions.filter(d => d.points <= points).at(-1) ?? divisions[0];
}
