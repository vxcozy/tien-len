'use client';

import { useId, type ReactNode } from 'react';
import Link from 'next/link';
import { divisionFor, type ClientGameState, type RoomState } from '@tienlen/shared';
import { DateReplay, DateResult } from './date-night';
import { wins } from '../../lib/date-night';
import { useReducedMotion } from '../../hooks/use-reduced-motion';
import { unlockSound } from '../../lib/sounds';
import { Harbor } from '../harbor';
import { Avatar } from './avatar';
import { VictoryEffect } from './victory-effect';
import { Confetti } from './confetti';
import { winCount, type SoloTable } from './solo-series';
import { levels } from '../../lib/rivalries';
import { routeBonus, stopCount } from '../../lib/adventure';
import { ChallengeReward } from '../collection/challenge-progress';
import { KeepNight } from '../collection/keepsake-dialog';
import { Fireworks } from '../gift/fireworks';
import { prizes } from '../../lib/challenges';
import { levelFor, type Collection, type PortraitId } from '../../lib/collection';

interface StandingsProps {
  profile?: Collection;
  saved?: boolean;
  state: ClientGameState;
  code?: string;
  room?: RoomState;
  solo?: SoloTable;
  connected: boolean;
  alert: ReactNode;
  onReplay?: () => void;
  onExit: () => void;
}

function VictoryConfetti() {
  const reducedMotion = useReducedMotion();
  return reducedMotion ? null : <Confetti active count={32} />;
}

function WinnerCrest({ name, portrait }: { name: string; portrait?: PortraitId }) {
  const silk = useId();
  return (
    <div className="standings-crest" aria-hidden="true">
      <svg viewBox="0 0 320 128" fill="none">
        <defs>
          <radialGradient id={silk} cy="75%" r="78%">
            <stop stopColor="#fff2a2" />
            <stop offset=".46" stopColor="#ffab38" />
            <stop offset="1" stopColor="#e63442" />
          </radialGradient>
        </defs>
        {[false, true].map(right => (
          <g key={String(right)} transform={right ? 'translate(320 0) scale(-1 1)' : undefined}>
            <g className="standings-light">
              <path d="M35 39Q53 32 71 39L67 68Q53 75 39 68Z" fill={`url(#${silk})`} stroke="#ffb858" />
              <path d="M46 37L48 70M60 37L58 70M36 45Q53 40 70 45" stroke="#ffda78" opacity=".7" />
              <ellipse cx="53" cy="69" rx="13" ry="3" fill="#993044" stroke="#ffd063" />
              <path d="M48 69Q53 65 52 57Q62 69 54 70Z" fill="#fff8b6" />
            </g>
            <path fill="#fff2b7" d="M95 19q1 9 7 10-6 1-7 10-1-9-7-10 6-1 7-10ZM57 88l3 6-3 6-3-6ZM117 9l2 4-2 4-2-4Z" />
            <path d="M144 117Q94 109 89 58" stroke="#ffc955" strokeWidth="3" />
            <path fill="#ffe182" d="M93 78Q77 68 87 47Q99 57 93 78ZM100 93Q77 89 74 70Q95 75 100 93ZM114 106Q93 113 79 94Q101 91 114 106ZM134 116Q117 129 99 115Q116 107 134 116Z" />
            <path fill="#ffb53b" d="M96 85Q94 68 110 60Q111 77 96 85ZM106 101Q99 85 113 75Q117 89 106 101ZM122 113Q107 104 117 89Q128 100 122 113Z" />
          </g>
        ))}
        <circle cx="160" cy="75" r="43" fill="#923346" stroke="#ffba36" strokeWidth="5" />
        <circle cx="160" cy="75" r="44" stroke="#fff5ad" strokeWidth="2" />
        <g fill="#ffd45e" stroke="#a74622" strokeWidth="2" strokeLinejoin="round">
          <path d="M139 35L132 11L149 21L160 4L171 21L188 11L181 35Q160 29 139 35Z" />
          <path d="M139 35Q160 29 181 35" stroke="#fff1a4" strokeWidth="4" />
          <path d="M160 14L165 21L160 28L155 21Z" fill="#e03446" />
        </g>
      </svg>
      <Avatar name={name} size="lg" mood="happy" portrait={portrait} />
    </div>
  );
}

export function Standings({ state, code, room, solo, connected, alert, onReplay, onExit, profile, saved }: StandingsProps) {
  const places = state.finishOrder.map(id => ({
    id,
    name: state.players.find(player => player.id === id)?.name ?? 'Player',
  }));
  const winner = places[0];
  const won = winner?.id === state.myPlayerId;
  const adventure = solo?.adventure;
  const series = adventure ? undefined : solo?.series;
  const today = adventure && profile?.date === adventure.date;
  const best = adventure && today ? profile?.adventurePlaces[adventure.index] : undefined;
  const finalStop = adventure && adventure.index === stopCount - 1;
  const date = state.dateNight;
  const broken = series?.brokenStreak;
  const previous = broken && places.find(player => player.id === broken.playerId);
  const rematch = won ? 'Defend your win' : `Rematch ${winner?.name ?? 'rivals'}`;
  const portrait = profile?.equipped.portrait;
  const reward = profile?.reward;
  const stake = state.settings.stake;
  const season = stake ? undefined : state.publicRecord?.season;
  const newBack = prizes.some(prize => reward?.unlocks.includes(prize.name));
  const celebrate = date?.champion || finalStop || (won && !date?.interrupted);
  const moonlit = state.settings.tableForTwo || (adventure?.theme ?? profile?.equipped.theme) === 'moonlit';

  function heading() {
    if (adventure && !today) return 'New day, new route';
    if (adventure) return finalStop ? 'Voyage complete!' : 'Stop complete!';
    if (date?.champion) return 'Date Night Champion';
    if (date?.interrupted) return 'Series ended';
    return won ? 'You Won!' : 'Game Over';
  }

  return (
    <main className="standings" data-series={solo ? 'solo' : undefined}>
      <Harbor showBoats />
      {celebrate && (moonlit
        ? <div className="moonlit-victory"><Fireworks /></div>
        : <VictoryConfetti />)}
      {won && !date?.interrupted && <VictoryEffect />}
      <div className="standings-content">
        <header>
          {solo && <p className="series-heading">{levels[solo.difficulty]} · {adventure
            ? `Stop ${adventure.index + 1} of ${stopCount}` : `Game ${solo.series.games}`}</p>}
          {winner && !date?.interrupted && <WinnerCrest name={winner.name} portrait={won ? portrait : undefined} />}
          <h1 className="font-brush">{heading()}</h1>
          {adventure && <p className="series-note" role="status">{!today ? 'A new route is ready for today.'
            : best ? `Your place #${state.finishOrder.indexOf(state.myPlayerId) + 1} · Best today #${best}` : 'Recording your finish…'}</p>}
          {date && <DateResult date={date} state={state} />}
          {winner && !date?.champion && !date?.interrupted && (
            <p className="standings-winner">
              <span>Winner</span>
              <bdi title={winner.name}>{winner.name}</bdi>
              {series && series.streak > 1 && (
                <strong className="series-streak">{series.streak} in a row</strong>
              )}
            </p>
          )}
          {broken && previous && winner && (
            <p className="series-comeback">
              {won ? 'You' : winner.name} ended {previous.id === state.myPlayerId ? 'your' : `${previous.name}’s`} {broken.length}-game streak!
            </p>
          )}
        </header>
        {state.publicRecord?.goldChange !== undefined && (
          <p className="series-note gold-result">
            {!!stake && (state.publicRecord.goldChange === 0 ? 'Entry returned · ' : stake * state.players.length + ' gold pot · ')}
            {state.publicRecord.goldChange > 0 && '+'}{state.publicRecord.goldChange} gold · {state.publicRecord.gold} total
          </p>
        )}
        {season && (
          <p className="series-heading">{season.change === undefined ? 'Walkover · No points' :
            `${divisionFor(season.points).name} · ${season.points} pts (${season.change > 0 ? '+' : ''}${season.change})`}</p>
        )}
        {room?.publicMatch && (
          <p className="series-note">{state.publicRecord
            ? `Public record · ${state.publicRecord.wins} wins in ${state.publicRecord.games} games`
            : 'Couldn’t save this result.'}</p>
        )}
        {state.settings.tableForTwo && (
          <KeepNight key={state.matchId} state={state}
            kept={!!profile?.keepsakes.some(card => card.matchId === state.matchId)} />
        )}
        {profile && reward && reward.matchId === state.matchId && (
          <section className="match-reward" role="status">
            <div>
              <strong>+{reward.xp} XP</strong>
              {reward.dailyBonus && <span>Daily bonus included</span>}
              {reward.adventureBonus && <span>Includes {routeBonus} XP for the voyage</span>}
              <b>{reward.newLevel ? 'New level' : 'Level'} {levelFor(profile.xp)}</b>
            </div>
            <progress aria-label="XP this level" max={100} value={profile.xp % 100} />
            <ChallengeReward reward={reward} lanterns={profile.lanterns} />
            {reward.unlocks.length > 0 && <p>Unlocked {reward.unlocks.join(' · ')}</p>}
            {!code && reward.unlocks.length > 0 && (
              <Link replace href={newBack ? '/collection?category=back' : '/collection'}>
                {newBack ? 'View card backs' : 'View collection'}
              </Link>
            )}
            {saved === false && <p>Progress is available in this tab only.</p>}
          </section>
        )}
        <ol aria-label="Final standings" className="standings-list">
          {places.map(({ id, name }, index) => (
            <li key={id}>
              <span className="standings-rank">#{index + 1}</span>
              <Avatar name={name} size="sm" mood={index === 0 ? 'happy' : undefined}
                portrait={id === state.myPlayerId ? portrait : undefined} />
              <bdi>{name}</bdi>
              {id === state.myPlayerId && name !== 'You' && <span className="standings-me">(you)</span>}
              {series && <span className="series-wins">{winCount(series.wins[id])}</span>}
              {date && <span className="series-wins">{winCount(wins(date, id))}</span>}
            </li>
          ))}
        </ol>
        {alert}
        {adventure ? (
          <button type="button" className="btn-primary" disabled={today && !best}
            onClick={() => {
              if (finalStop || !today) return onExit();
              unlockSound();
              solo.nextStop();
            }}>
            {finalStop || !today ? 'View route' : 'Next stop'}
          </button>
        ) : date && room && onReplay ? (
          <DateReplay state={state} room={room} connected={connected} onReplay={onReplay} />
        ) : onReplay ? (
          <button type="button" className="btn-primary" disabled={!connected}
            onClick={() => { unlockSound(); onReplay(); }}>
            {stake ? 'Find another · ' + stake + ' gold' : room?.publicMatch ? 'Find another table' : solo ? rematch : 'Play Again'}
          </button>
        ) : (
          <p role="status">{room?.publicMatch ? 'Leave to play ranked for free.' : 'Waiting for the host to start a rematch.'}</p>
        )}
        {series && <p className="series-note">Same rivals · Winner leads</p>}
        <div className="standings-actions">
          {solo && !adventure && (
            <button type="button" className="standings-exit" onClick={() => {
              unlockSound();
              solo.newRivals();
            }}>New rivals</button>
          )}
          {adventure && today && onReplay && (
            <button type="button" className="standings-exit" disabled={!best}
              onClick={() => { unlockSound(); onReplay(); }}>Retry this deal</button>
          )}
          {(!adventure || (today && !finalStop)) && (
            <button type="button" className="standings-exit" onClick={onExit}>
              {code ? 'Leave Room' : adventure ? 'Back to route' : 'Back to home'}
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
