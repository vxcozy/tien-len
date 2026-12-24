import type { TurnHistoryEntry } from '@tienlen/shared';
import { combinationLabel } from '@tienlen/engine';

export function GameLog({ history }: { history: TurnHistoryEntry[] }) {
  if (!history.length) return <p>No cards played yet.</p>;
  return (
    <ol className="divide-y divide-border text-sm" reversed>
      {[...history].reverse().map((entry, index) => (
        <li key={history.length - index} className="py-2">
          <strong className="break-words text-gold">{entry.playerName}</strong>{' '}
          {entry.action === 'pass' ? 'passed' : entry.combination ? `played ${combinationLabel(entry.combination)}` : 'played'}
        </li>
      ))}
    </ol>
  );
}
