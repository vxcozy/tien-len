'use client';

import { combinationLabel } from '@tienlen/engine';
import type { Combination } from '@tienlen/shared';

interface GameControlsProps {
  grid: boolean;
  onSwitchView: () => void;
  canPlay: boolean;
  canPass: boolean;
  isMyTurn: boolean;
  selectedCount: number;
  selectedCombination: Combination | null;
  opening: boolean;
  onPlay: () => void;
  onPass: () => void;
  onSort: () => void;
}

export function GameControls({
  canPlay, canPass, isMyTurn, selectedCount, selectedCombination,
  opening, onPlay, onPass, onSort, grid, onSwitchView,
}: GameControlsProps) {
  function prompt() {
    if (!isMyTurn) return '';
    if (canPlay && selectedCombination) return combinationLabel(selectedCombination);
    if (opening) return 'Include the 3♠ in your opening play';
    if (selectedCount && !selectedCombination) return 'Choose a valid combination';
    if (selectedCount) return canPass ? 'Choose a higher play or pass' : 'Choose a different opening play';
    return canPass ? 'Beat the cards on the table or pass' : 'Select cards to lead';
  }

  return (
    <div className="relative mx-auto w-full max-w-md">
      <p role="status" className="h-7 truncate text-center text-[13px] font-semibold text-gold">{prompt()}</p>
      <div className="grid grid-cols-[1fr_1fr_1fr_1.4fr] gap-2 text-base sm:text-lg">
        <button type="button" onClick={onSwitchView} className="btn-utility"
          aria-label={grid ? 'Fan view' : 'Grid view'}>{grid ? 'Fan' : 'Grid'}</button>
        <button onClick={onSort} className="btn-utility h-12">Sort</button>
        <button onClick={onPass} disabled={!isMyTurn || !canPass} className="btn-ghost">Pass</button>
        <button onClick={onPlay} disabled={!isMyTurn || !canPlay} className="btn-primary">
          {selectedCount > 0 ? `Play ${selectedCount}` : 'Play'}
        </button>
      </div>
    </div>
  );
}
