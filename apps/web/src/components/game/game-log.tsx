import type { TurnHistoryEntry } from '@tienlen/shared';
import { combinationLabel } from '@tienlen/engine';

export function GameLog({ history }: { history: TurnHistoryEntry[] }) {
  if (!history.length) return <p className="menu-empty">No cards played yet. Your first play will appear here.</p>;
  return (
    <ol className="divide-y divide-border text-sm" reversed>
      {[...history].reverse().map((entry, index) => (
        <li key={history.length - index} className="log-entry">
          <strong className="break-words text-gold">{entry.playerName}</strong>
          <span>{entry.action === 'pass' ? 'passed' : entry.combination ? `played ${combinationLabel(entry.combination)}` : 'played'}</span>
        </li>
      ))}
    </ol>
  );
}
