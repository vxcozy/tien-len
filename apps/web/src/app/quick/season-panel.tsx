import { divisionFor, divisions, type PlayerRecord } from '@tienlen/shared';
import { Panel } from '@/components/game/panel';

export type Leader = { nickname: string; points: number; place: number; wins: number; me: boolean };

export function SeasonPanel({ season, leaders }: { season: PlayerRecord['season']; leaders: Leader[] }) {
  const { points, month, place } = season;
  const current = divisionFor(points);
  const next = divisions.find(d => d.points > points);
  const title = new Date(month + '-01T00:00Z').toLocaleDateString('en', {
    month: 'long', year: 'numeric', timeZone: 'UTC',
  });
  return (
    <Panel title="Leaderboard" trigger={<>
      <svg className="medal" viewBox="0 0 44 44" width="40" height="40" aria-hidden="true">
        <path fill="#c74b45" d="M11 22h22l3 21-14-7-14 7z"/>
        <path fill="#cc7628" stroke="#fff0a2" strokeWidth="2" d="M22 2 40 13 34 31 22 37 10 31 4 13Z"/>
        <path fill="#ffe792" d="m22 7 4 8 9 1-7 6 2 8-8-4-8 4 2-8-7-6 9-1Z"/>
      </svg>
      <span>{current.name} · {points} pts<small>Leaderboard ›</small></span>
    </>}>
      <h3>{title}</h3>
      <p>{place ? 'Your place #' + place : 'Play a ranked hand to join.'}
        {next && ' · ' + (next.points - points) + ' pts to ' + next.name}</p>
      {leaders.length > 0 ? (
        <ol className="leaders" aria-label="Top ten">
          {leaders.map(({ nickname, points, wins, me, place }, i) => (
            <li key={i} data-me={me}>
              <span>#{place}</span>
              <bdi>{nickname}{me && ' (you)'}</bdi>
              <span>{wins}W</span>
              <strong>{points} pts</strong>
            </li>
          ))}
        </ol>
      ) : <p>Win the first game of the season to take the lead.</p>}
      <p>Win 12 points for each opponent. A loss costs 6 and a forfeit costs 12. Scores stop at zero. A walkover earns no points.</p>
      <p>Seasons start on the first of each month at midnight UTC. Keep your highest division as a badge in My record.</p>
      <ul className="divisions">
        {divisions.map(d => <li key={d.name} data-active={current === d}>{d.name} · {d.points}</li>)}
      </ul>
    </Panel>
  );
}
