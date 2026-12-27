import Link from 'next/link';
import { dailyGoals, prizes } from '../../lib/challenges';
import { isUnlocked, type Collection } from '../../lib/collection';
import { CardBack } from './card-back';
import { Lantern } from './lantern';

function Harbor() {
  return (
    <svg className="daily-harbor" viewBox="0 0 120 52" aria-hidden="true" focusable="false">
      <circle cx="85" cy="19" r="15" fill="var(--gold)" />
      <path d="M0 36 22 28 37 31 59 22 81 32 103 17 120 23V37H0Z" fill="var(--surface)" />
      <path d="M43 7V33M26 33H66L58 39H32Z" stroke="currentColor" fill="currentColor" />
      <path d="M40 11Q30 16 25 30L40 28ZM46 6Q61 14 62 30L46 27Z" fill="var(--daily-coral)" />
      <path d="M32 20 40 18M28 25 40 23M46 14 56 17M46 20 60 23" stroke="var(--gold)" />
      <path d="M15 41H54M37 45H58M68 38H107M77 42H96M83 46H90" fill="none"
        stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function DailyBoard({ profile, saved }: { profile: Collection; saved: boolean }) {
  const goals = dailyGoals(profile);
  if (!goals.length) return <p role="status">Loading today’s challenges…</p>;

  return (
    <div className="daily-board">
      {!saved && <p className="daily-warning" role="status">Session only. This browser can’t save your progress.</p>}
      <ul aria-label="Today’s goals">
        {goals.map(({ id, label, progress, target }) => {
          const complete = progress >= target;
          return (
            <li key={id} className="daily-goal">
              <Lantern lit={complete} />
              <div>
                <div className="daily-label" aria-hidden="true">
                  <b>{label}</b>
                  <span>{progress}/{target}</span>
                </div>
                <progress aria-label={label} value={progress} max={target}
                  aria-valuetext={`${progress} of ${target}${complete ? ', complete' : ''}`} />
              </div>
            </li>
          );
        })}
      </ul>
      <p className="daily-rules">
        After each game, you automatically earn <strong>1 {saved && 'permanent '}lantern</strong> per
        completed challenge. You only need to win if the goal says so. Goals reset at local midnight.
      </p>
      <div className="daily-total">
        <span>Lifetime lanterns <strong>{profile.lanterns}</strong></span>
        <Harbor />
      </div>
      <ul className="daily-prizes" aria-label="Card back rewards">
        {prizes.map(prize => {
          const unlocked = isUnlocked(profile, 'back', prize.id);
          return (
            <li key={prize.id}>
              <span className="daily-preview"><CardBack back={prize.id} /></span>
              <b>{prize.name}</b>
              <span>{prize.cost} {prize.cost === 1 ? 'lantern' : 'lanterns'}</span>
              <strong data-unlocked={unlocked}>{unlocked ? 'Unlocked' : 'Locked'}</strong>
            </li>
          );
        })}
      </ul>
      <Link href="/collection?category=back">Equip a card back <span aria-hidden="true">→</span></Link>
    </div>
  );
}
