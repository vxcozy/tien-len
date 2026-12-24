'use client';

import { combinationLabel } from '@tienlen/engine';
import { useEffect, useState } from 'react';
import type { Combination } from '@tienlen/shared';

interface GameControlsProps {
  grid: boolean;
  onSwitchView: () => void;
  canPlay: boolean;
  canPass: boolean;
  isMyTurn: boolean;
  deadline?: number;
  selectedCount: number;
  selectedCombination: Combination | null;
  opening: boolean;
  onPlay: () => void;
  onPass: () => void;
  onSort: () => void;
  onHint?: () => boolean;
  onClear: () => void;
}

function Countdown({ deadline }: { deadline: number }) {
  const [seconds, setSeconds] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [deadline]);

  return (
    <span role="timer" aria-label="Time left this turn"
      className={`min-w-9 text-right font-bold tabular-nums ${seconds !== null && seconds <= 5 ? 'text-orange-300' : ''}`}>
      {seconds !== null && `${seconds}s`}
    </span>
  );
}

export function GameControls({
  canPlay, canPass, isMyTurn, selectedCount, selectedCombination,
  opening, onPlay, onPass, onSort, grid, onSwitchView, onHint, onClear, deadline,
}: GameControlsProps) {
  const [noMove, setNoMove] = useState(false);
  if (noMove && !isMyTurn) setNoMove(false);

  function prompt() {
    if (!isMyTurn) return '';
    if (noMove && !selectedCount) return 'No higher play. Tap Pass.';
    if (canPlay && selectedCombination) return combinationLabel(selectedCombination);
    if (opening) return 'Include the 3♠ in your opening play';
    if (selectedCount && !selectedCombination) return 'Choose a valid combination';
    if (selectedCount) return canPass ? 'Choose a higher play or pass' : 'Choose a different opening play';
    return canPass ? 'Beat the cards on the table or pass' : 'Select cards to lead';
  }

  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="flex h-7 justify-center gap-1 text-[13px] font-semibold text-gold">
        <p role="status" className="truncate">{prompt()}</p>
        {deadline !== undefined && <Countdown key={deadline} deadline={deadline} />}
      </div>
      <div className={onHint
        ? 'grid grid-cols-[repeat(4,1fr)_1.45fr] gap-1 text-sm sm:gap-2 sm:text-lg'
        : 'grid grid-cols-[1fr_1fr_1fr_1.4fr] gap-2 text-base sm:text-lg'}>
        <button type="button" onClick={onSwitchView} className="btn-utility"
          aria-label={grid ? 'Fan view' : 'Grid view'}>{grid ? 'Fan' : 'Grid'}</button>
        <button onClick={onSort} className="btn-utility h-12">Sort</button>
        {onHint && (
          <button onClick={selectedCount ? onClear : () => setNoMove(!onHint())}
            disabled={!isMyTurn} className="btn-utility">
            {selectedCount ? 'Clear' : 'Hint'}
          </button>
        )}
        <button onClick={onPass} disabled={!isMyTurn || !canPass} className="btn-ghost">Pass</button>
        <button onClick={onPlay} disabled={!isMyTurn || !canPlay} className="btn-primary">
          {selectedCount > 0 ? `Play ${selectedCount}` : 'Play'}
        </button>
      </div>
    </div>
  );
}
