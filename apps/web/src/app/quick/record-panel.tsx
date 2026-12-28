import { divisionFor, type PlayerRecord } from '@tienlen/shared';
import { Panel } from '@/components/game/panel';
import { Avatar } from '@/components/game/avatar';
import { useCollection } from '@/stores/collection-store';

export function RecordPanel({ record }: { record: PlayerRecord }) {
  const { profile } = useCollection();
  const { games, wins, streak, best, chops, biggest } = record;
  return (
    <Panel title="My record" trigger={<>
      <Avatar name="You" portrait={profile.equipped.portrait} size="sm" />
      <span>My record · {wins} {wins === 1 ? 'win' : 'wins'}</span> ›
    </>}>
      <h3>{record.nickname || 'Your public tables'}</h3>
      {record.season.pastBest !== undefined && <p className="season-badge">
        ✦ {divisionFor(record.season.pastBest).name} · Best past season
      </p>}
      <dl className="record-grid">
        {Object.entries({
          Games: games, Wins: wins, 'Win rate': games ? Math.round(wins / games * 100) + '%' : '—',
          'Pigs chopped': chops, 'Win streak': streak, 'Best streak': best,
        }).map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <p>{biggest ? 'Biggest win · An opponent still held ' + biggest + (biggest === 1 ? ' card.' : ' cards.')
        : 'Win your first public hand to set a record.'}</p>
      <p>Start with 300 gold. Claim 100 more each day after midnight UTC. Finish a ranked game for 10 gold or win for 30. Gold is free and has no cash value.</p>
      <p>Public results follow this browser. Clearing site data starts a new record.</p>
    </Panel>
  );
}
