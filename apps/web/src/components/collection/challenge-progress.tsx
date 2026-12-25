import type { ClientGameState } from '@tienlen/shared';
import { dailyGoals, matchProgress, prizes } from '../../lib/challenges';
import type { Profile, Reward } from '../../lib/collection';

export function GoalBadge({ profile }: { profile: Profile }) {
  const goals = dailyGoals(profile);
  const completed = goals.filter(goal => goal.progress === goal.target).length;
  return (
    <span className="goal-badge" data-lit={completed === 3}>
      <svg viewBox="0 0 36 44" width="33" height="40" aria-hidden="true">
        <path d="M18 1v8m0 25v7m-3-4-1 5m7-5 1 5" stroke="#ffc14f" strokeWidth="2.5" />
        <rect x="10" y="5" width="16" height="31" rx="3" fill="#ffcf69" />
        <rect x="3" y="9" width="30" height="23" rx="10" fill="#dd3448" stroke="#ff9b45" />
        <ellipse cx="18" cy="20.5" rx="9" ry="12" fill="#ff7934" stroke="#ffdb69" />
        <path d="m18 12 2.4 6 4 2.5-4 2.5-2.4 6-2.4-6-4-2.5 4-2.5Z" fill="#fff7ac" />
      </svg>
      <span>Daily<small>{goals.length ? `${completed}/3` : 'Goals'}</small></span>
    </span>
  );
}

export function HandGoals({ profile, game }: { profile: Profile; game: ClientGameState }) {
  const goals = dailyGoals(profile);
  if (!goals.length) return null;
  const counts = matchProgress(game);
  return (
    <section className="hand-goals" aria-label="Daily challenges">
      <h3>Daily challenges</h3>
      <ul>
        {goals.map(({ id, label, target, progress }) => {
          const pending = Math.min(target - progress, counts[id] ?? 0);
          return (
            <li key={id}>
              <span>{label}</span>
              <b>{progress === target ? 'Done' : `${progress}/${target}`}</b>
              {pending > 0 && <strong>+{pending}</strong>}
            </li>
          );
        })}
      </ul>
      <small>New progress counts when the game ends.</small>
    </section>
  );
}

export function ChallengeReward({ reward, lanterns }: { reward: Reward; lanterns: number }) {
  if (!reward.challenges.length) return null;
  const next = prizes.find(prize => prize.cost > lanterns);
  const count = reward.challenges.length;
  return (
    <section className="challenge-award" aria-label="Daily challenges completed">
      <strong>+{count} {count === 1 ? 'lantern' : 'lanterns'}</strong>
      <span>{reward.challenges.join(' · ')}</span>
      <small>{next ? `${lanterns}/${next.cost} toward ${next.name}` : `${lanterns} lanterns collected`}</small>
    </section>
  );
}
