'use client';

import { useStyleLocker, type VictoryId } from '../../stores/style-locker';

export function VictoryArt({ id }: { id: VictoryId }) {
  return (
    <svg width="44" height="44" viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false"
      stroke="oklch(98% .07 89)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {id === 'none' && (
        <path strokeWidth="3" d="M40 24a16 16 0 1 1-32 0 16 16 0 1 1 32 0ZM13 13l22 22" />
      )}
      {id === 'lanterns' && <>
        <path fill="oklch(68% .2 31)" d="M8 9Q24 1 40 9L35 35Q24 42 13 35Z" />
        <path fill="oklch(84% .15 76)" d="M16 7Q24 4 32 7L29 36H19Z" />
        <path d="M9 14Q24 7 39 14M11 29Q24 23 37 29" />
        <ellipse fill="oklch(50% .15 18)" cx="24" cy="35" rx="11" ry="4" />
        <path fill="oklch(98% .09 94)" d="M24 36Q18 35 23 29L25 24Q33 37 24 36Z" />
        <path d="M4 19V24M43 27V30M32 41V45M9 2V4" />
      </>}
      {id === 'lotus' && <>
        <path fill="oklch(70% .13 175)" d="M24 37Q10 46 2 34L17 30H31L46 34Q38 46 24 37Z" />
        <path fill="oklch(69% .21 356)" d="M24 36Q6 36 3 18Q15 19 24 26Q33 19 45 18Q42 36 24 36Z" />
        <path fill="oklch(79% .145 9)" d="M24 36Q9 28 12 10Q21 16 24 22Q27 16 36 10Q39 28 24 36Z" />
        <path fill="oklch(91% .07 9)" d="M24 36Q11 19 24 3Q37 19 24 36Z" />
        <path fill="oklch(82% .16 79)" d="M24 33Q18 27 24 20Q30 27 24 33Z" />
      </>}
      {id === 'koi' && <>
        <path fill="oklch(71% .18 44)" d="M29 33Q39 34 41 43L33 41 26 46Q23 39 29 33ZM21 18Q35 15 40 25L31 24Q26 29 21 18ZM8 15Q3 25 10 30L16 22Z" />
        <path fill="oklch(85% .15 83)" d="M31 38C6 37 1 10 17 5Q30 1 30 11Q30 15 22 19Q12 26 31 34Z" />
        <path fill="oklch(69% .21 35)" d="M14 8Q24 1 29 10Q20 9 20 16Q14 16 14 8Z" stroke="none" />
        <path d="M9 21Q14 23 16 18M12 27Q16 28 17 24M17 32Q20 32 21 29" />
        <circle fill="oklch(30% .07 269)" cx="24" cy="11" r="2.5" />
        <circle cx="37" cy="9" r="2" /><circle cx="43" cy="4" r="1" />
      </>}
    </svg>
  );
}

// Behind the standings, leaving the winner and replay controls unobstructed.
export function VictoryEffect() {
  const { victory } = useStyleLocker();
  if (victory.id === 'none') return null;
  return (
    <div className="locker-victory" data-effect={victory.id} aria-hidden="true">
      {['left', 'right'].map(side => (
        <div key={side}>
          {[0, 1, 2].map(index => <span key={index}><VictoryArt id={victory.id} /></span>)}
        </div>
      ))}
    </div>
  );
}
