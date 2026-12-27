import type { ClientGameState, RoomState } from '@tienlen/shared';
import { matchPoint, wins, type DateNight } from '../../lib/date-night';
import { unlockSound } from '../../lib/sounds';

export function DateScore({ date, me, partner }: {
  date: DateNight; me: string; partner: { id: string; name: string };
}) {
  const point = matchPoint(date);
  const mine = wins(date, me);
  const theirs = wins(date, partner.id);
  return (
    <div className="date-score" role="status" data-point={point}>
      <span className="sr-only">
        Best of {date.bestOf}. You {mine}, {partner.name} {theirs}. {point && 'Match point.'}
      </span>
      <div aria-hidden="true">
        <strong>{point ? 'Match point' : `Best of ${date.bestOf}`}</strong>
        <div className="date-tally">
          <span>You<b>{mine}</b></span>
          <span><bdi>{partner.name}</bdi><b>{theirs}</b></span>
        </div>
      </div>
    </div>
  );
}

export function DateResult({ date, state }: { date: DateNight; state: ClientGameState }) {
  const winner = state.players.find(player => player.id === date.champion);
  const other = state.players.find(player => player.id !== date.champion);
  if (!winner || !other) return (
    <p className="date-summary">
      {date.interrupted ? 'Partner left · No point awarded' :
        `Best of ${date.bestOf} · ${matchPoint(date) ? 'Match point next' : 'Hand ' + date.winners.length}`}
    </p>
  );
  return (
    <div className="date-medal">
      <p><bdi>{winner.name}</bdi> takes the series</p>
      <div aria-hidden="true" className="date-gems">
        {date.winners.map((id, index) => (
          <svg key={index} viewBox="0 0 32 32" width="28" height="28" data-win={id === winner.id}>
            <path fill="currentColor" stroke="#ffdb94" strokeWidth="1.6"
              d="M16 28C11 24 2 18 2 11A7.5 7.5 0 0 1 16 7A7.5 7.5 0 0 1 30 11C30 18 21 24 16 28Z" />
            <path fill="#fff5c4" d="M10 6l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" />
          </svg>
        ))}
      </div>
      <p>{wins(date, winner.id)}–{wins(date, other.id)} against <bdi>{other.name}</bdi></p>
    </div>
  );
}

export function DateReplay({ state, room, connected, onReplay }: {
  state: ClientGameState; room: RoomState; connected: boolean; onReplay: () => void;
}) {
  const offer = room.rematchOffer?.matchId === state.matchId ? room.rematchOffer : undefined;
  const waiting = offer?.playerId === state.myPlayerId;
  const partner = room.players.find(player => player.id !== state.myPlayerId);
  const next = state.dateNight?.champion ? 'New series' : 'Next hand';
  const message = !partner ? 'Your partner left.' : !partner.isConnected ? 'Waiting for your partner to reconnect…'
    : waiting ? `Waiting for ${partner.name}…` : offer ? `${partner.name} is ready!` : 'Deal when you’re both ready.';
  return (
    <div className="date-replay">
      <p role="status">{message}</p>
      <button type="button" className={waiting ? 'btn-secondary' : 'btn-primary'}
        disabled={!connected || partner?.isConnected === false}
        onClick={() => { unlockSound(); onReplay(); }}>
        {!partner ? 'Invite someone new' : waiting ? 'Cancel request' : next}
      </button>
    </div>
  );
}
