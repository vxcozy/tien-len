import Link from 'next/link';
import { adventureRoute, routeBonus, stopCount, type AdventureStop } from '../../lib/adventure';
import { catalog, type Collection } from '../../lib/collection';
import { levels } from '../../lib/rivalries';
import { Harbor } from '../harbor';
import { TableArt } from '../collection/table-art';
import { Avatar } from './avatar';

function Passage({ completed }: { completed: number }) {
  const ports = [[104, 39], [190, 21], [284, 38]];
  const [x, y] = completed ? ports[completed - 1] : [26, 22];
  return (
    <svg viewBox="0 0 320 68" className="voyage-passage" fill="none" aria-hidden="true">
      <path d="M26 22C60 46 80 39 104 39S159 21 190 21 242 48 284 38"
        stroke="#9bede4" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 6" />
      {ports.map(([cx, cy], index) => (
        <g transform={`translate(${cx} ${cy})`} key={cx}>
          <circle r="11" fill={index < completed ? '#ff994a' : '#133858'} stroke="#ffda8e" strokeWidth="2"/>
          <path d="M-5 0H5M0-5V5" stroke="#ffda8e" strokeWidth="2" transform="rotate(45)"/>
          <path d="M-14 19H14M-6 23H5" stroke="#ffeda8" strokeLinecap="round" opacity=".6"/>
        </g>
      ))}
      <g transform={`translate(${x} ${y})`}>
        <g className="voyage-boat">
          <circle r="18" fill="#ffc064" opacity=".18"/>
          <path fill="#fff0af" d="M-1-17V3H-15Q-5-5-1-17Z"/>
          <path fill="#ff815a" d="M2-14Q14-8 15 3H2Z"/>
          <path stroke="#851f36" fill="#eb5350" d="M-21 4Q0 9 21 4L13 13H-13Z"/>
          <path stroke="#ffd379" strokeWidth="2" d="M-21 4Q0 9 21 4"/>
        </g>
      </g>
    </svg>
  );
}

export function AdventureMap({ profile, saved, onEnter }: {
  profile: Collection; saved: boolean; onEnter: (stop: AdventureStop) => void;
}) {
  const stops = adventureRoute(profile.date);
  const places = profile.adventurePlaces;
  const complete = places.length === stopCount;
  return (
    <main className="voyage">
      <Harbor showBoats />
      <div className="voyage-chart">
        <header>
          <Link href="/" replace>‹ Home</Link>
          <span>Daily Solo Adventure</span>
        </header>
        <h1>{complete ? 'Voyage complete!' : 'Lantern Voyage'}</h1>
        <p>{complete ? `You reached all three stops with ${places.filter(p => p === 1).length} of 3 wins.`
          : `Finish all three hands for +${routeBonus} XP. Every finish opens the next stop.`}</p>
        <Passage completed={places.length} />
        {!saved && <p role="status">Progress stays in this tab only.</p>}
        {!stops.length && <p role="status">Loading today’s route…</p>}
        <ol aria-label="Today’s route">
          {stops.map(stop => {
            const place = places[stop.index];
            const locked = stop.index > places.length;
            const name = catalog.theme.find(t => t.id === stop.theme)?.name;
            return (
              <li key={stop.index}>
                <button type="button" className="voyage-stop theme-sample" data-theme={stop.theme}
                  aria-current={stop.index === places.length ? 'step' : undefined}
                  disabled={locked} onClick={() => onEnter(stop)}>
                  <TableArt theme={stop.theme} />
                  <span className="voyage-info">
                    <small>Stop {stop.index + 1} · {levels[stop.difficulty]}</small>
                    <b>{name}</b>
                    <span className="voyage-rivals">
                      {stop.rivals.map(name => <Avatar key={name} name={name} size="sm" />)}
                      {stop.rivals.join(', ')}
                    </span>
                  </span>
                  <span className="voyage-action">
                    {place && <strong>{place === 1 ? '★ Won' : `Best #${place}`}</strong>}
                    <span>{locked ? 'Locked' : place ? 'Replay' : 'Play ›'}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="voyage-rules">Only your first finish at a stop earns rewards. Retry the same deal to improve your place. A new route arrives at local midnight.</p>
      </div>
    </main>
  );
}
