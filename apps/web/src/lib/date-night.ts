import type { ClientGameState } from '@tienlen/shared';

export type DateNight = NonNullable<ClientGameState['dateNight']>;

export function wins(date: DateNight, id: string) {
  return date.winners.filter(winner => winner === id).length;
}

export function matchPoint(date: DateNight) {
  return !date.champion && date.winners.some(id => wins(date, id) === Math.floor(date.bestOf / 2));
}
