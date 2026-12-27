'use client';

import { useId } from 'react';
import type { Difficulty } from '@tienlen/engine';
import type { ClientGameState } from '@tienlen/shared';
import { catalog, type PortraitId } from '../../lib/collection';
import { stopCount, type AdventureStop } from '../../lib/adventure';
import { levels, rivalFor, type Series } from '../../lib/rivalries';
import { Avatar, type AvatarMood } from './avatar';
import { Panel } from './panel';

export type SoloTable = {
  series: Series;
  difficulty: Difficulty;
} & (
  | { adventure?: undefined; newRivals: () => void }
  | { adventure: AdventureStop; nextStop: () => void }
);

export function DifficultyPicker({ value, onChange }: {
  value: Difficulty;
  onChange: (level: Difficulty) => void;
}) {
  const levelId = useId();
  return (
    <Panel title="Solo difficulty" describedBy={levelId} trigger={<>
      <svg aria-hidden="true" viewBox="0 0 20 20" width="18" fill="currentColor">
        <rect x="1" y="11" width="4" height="7" rx="1" />
        <rect x="8" y="6" width="4" height="12" rx="1" opacity={value === 'relaxed' ? .25 : 1} />
        <rect x="15" y="1" width="4" height="17" rx="1" opacity={value === 'expert' ? 1 : .25} />
      </svg>
      <span id={levelId}>{levels[value]}</span>
      <svg aria-hidden="true" viewBox="0 0 12 8" width="12">
        <path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    </>}>
      <form method="dialog" className="level-list">
        {(Object.keys(levels) as Difficulty[]).map(level => (
          <button key={level} type="submit" value={level} aria-pressed={value === level}
            onClick={() => onChange(level)}>
            <Avatar name={guides[level]} size="md" />
            <span><strong>{levels[level]}</strong>{approach[level]}</span>
            {value === level && <span aria-hidden="true">✓</span>}
          </button>
        ))}
      </form>
    </Panel>
  );
}

export function winCount(count = 0) {
  return `${count} ${count === 1 ? 'win' : 'wins'}`;
}

const guides = { relaxed: 'Hoa', classic: 'Minh', expert: 'Mai' };
const approach = {
  relaxed: 'Rivals keep their moves simple.',
  classic: 'Each rival plays their own style.',
  expert: 'Rivals plan their last moves and may pass to protect a bomb.',
};

export function RivalPanel({ state, solo, portrait, mood }: {
  state: ClientGameState;
  solo: SoloTable;
  portrait: PortraitId;
  mood: AvatarMood;
}) {
  const { series, difficulty, adventure } = solo;
  const players = [...state.players].sort((a, b) => (series.wins[b.id] ?? 0) - (series.wins[a.id] ?? 0));
  return (
    <Panel title="Rivals and scores" trigger={
      <span className="series-trigger">
        <Avatar name="You" size="sm" portrait={portrait} mood={mood} />
        <span>{adventure ? `Stop ${adventure.index + 1}` : `Game ${state.phase === 'gameEnd' ? series.games : series.games + 1}`} <span aria-hidden="true">▾</span></span>
      </span>
    }>
      <div className="rival-guide">
        {adventure && <h3>Stop {adventure.index + 1} of {stopCount} · {catalog.theme.find(t => t.id === adventure.theme)?.name}</h3>}
        <p><strong>{levels[difficulty]}</strong> · {approach[difficulty]}</p>
        <ul>
          {players.map(player => {
            const me = player.id === state.myPlayerId;
            const rival = rivalFor(player.name);
            return (
              <li key={player.id}>
                <Avatar name={player.name} portrait={me ? portrait : undefined} size="sm" />
                <div>
                  <b>{player.name}</b>
                  {rival && <span> · {rival.style}</span>}
                  <small>{me ? 'Your seat' : rival?.tell}</small>
                </div>
                {!adventure && <strong>{winCount(series.wins[player.id])}</strong>}
              </li>
            );
          })}
        </ul>
        {adventure ? <p>Finish the hand to mark this stop. Replay today’s deal to improve your best place.</p>
          : <p>First place earns one win. The winner leads the next game. Leaving the table ends the series.</p>}
      </div>
    </Panel>
  );
}
