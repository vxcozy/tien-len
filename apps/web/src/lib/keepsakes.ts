import type { ClientGameState } from '@tienlen/shared';

export const albumLimit = 50;
export const captionLimit = 36;

export interface Keepsake {
  matchId: string;
  playedAt: number;
  winner: string;
  partner: string;
  /** True when the eventual champion took this hand, in deal order. */
  hands: boolean[];
  pairedHearts: number;
  cards: string[];
  caption: string;
}

// Only the final public play belongs on the postcard. Never persist a private
// hand, a room invitation, player IDs or the rest of the turn history.
export function keepsakeFor(game: ClientGameState): Keepsake | null {
  const { matchId, players, finishOrder, dateNight, settings } = game;
  if (!matchId || !settings.tableForTwo || game.phase !== 'gameEnd' || players.length !== 2) return null;
  const winner = players.find(p => p.id === finishOrder[0]);
  const partner = players.find(p => p.id === finishOrder[1]);
  if (!winner || !partner || winner.handSize !== 0) return null;
  if (settings.bestOf && !dateNight) return null;
  if (dateNight && (dateNight.interrupted || dateNight.champion !== winner.id)) return null;

  const last = game.turnHistory.at(-1);
  if (last && (last.action !== 'play' || last.playerId !== winner.id || !last.combination)) return null;
  return {
    matchId, winner: winner.name, partner: partner.name,
    // Older servers only timestamp individual plays.
    playedAt: game.finishedAt ?? last?.timestamp ?? 0,
    hands: dateNight ? dateNight.winners.map(id => id === winner.id) : [true],
    pairedHearts: game.pairedHearts ?? 0,
    cards: last?.combination?.cards.map(card => card.id) ?? [],
    caption: '',
  };
}

export function recap({ hands }: Keepsake) {
  const wins = hands.filter(Boolean).length;
  const losses = hands.length - wins;
  const score = `${wins}–${losses}`;
  const title = hands.length === 1 ? 'A hand for two'
    : !losses ? 'A clean sweep'
    : hands.slice(0, wins - 1).every(won => !won) ? 'The comeback'
    : losses === wins - 1 ? 'Down to the wire' : 'A night at the harbor';
  return { score, title, format: hands.length === 1 ? 'Table for Two' : `Best of ${2 * wins - 1}` };
}

function readKeepsake(value: unknown): Keepsake | null {
  if (!value || typeof value !== 'object') return null;
  const { matchId, playedAt, winner, partner, hands, pairedHearts, cards, caption } = value as Keepsake;
  if (typeof matchId !== 'string' || !matchId || matchId.length > 100 ||
      !Number.isSafeInteger(playedAt) || playedAt <= 0 || playedAt > 8640000000000000 ||
      ![winner, partner].every(name => typeof name === 'string' && name.length > 0 && name.length <= 20) ||
      !Number.isSafeInteger(pairedHearts) || pairedHearts < 0 ||
      typeof caption !== 'string' || caption.length > captionLimit ||
      !Array.isArray(hands) || hands.length > 5 || !hands.every(h => typeof h === 'boolean') ||
      !hands.at(-1) || !Array.isArray(cards) || cards.length > 13 ||
      !cards.every(id => typeof id === 'string' && /^(10|[2-9JQKA])[scdh]$/.test(id)) ||
      new Set(cards).size !== cards.length) return null;
  const wins = hands.filter(Boolean).length;
  if (wins > 3 || wins * 2 <= hands.length) return null;
  return { matchId, playedAt, winner, partner, hands, pairedHearts, cards, caption };
}

export function readAlbum(raw: unknown): Keepsake[] {
  if (!Array.isArray(raw)) return [];
  const album: Keepsake[] = [];
  for (const entry of raw.slice(0, albumLimit)) {
    const card = readKeepsake(entry);
    if (card && !album.some(item => item.matchId === card.matchId)) album.push(card);
  }
  return album;
}
