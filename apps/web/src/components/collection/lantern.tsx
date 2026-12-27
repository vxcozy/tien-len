export function Lantern({ lit }: { lit: boolean }) {
  return (
    <svg className="daily-lantern" data-lit={lit} viewBox="0 0 44 58" width="44" height="58"
      aria-hidden="true" focusable="false" fill="currentColor">
      <path d="M22 0V48" stroke="currentColor" strokeWidth="1.5" />
      <path d="M21 47H23L26 55Q22 57 18 55Z" />
      <circle cx="22" cy="46" r="2.2" />
      <path d="M15 10C-1 14-1 34 15 40H29C45 34 45 14 29 10Z"
        fill="var(--silk)" stroke="currentColor" strokeWidth="1.5" />
      <ellipse cx="22" cy="25" rx="12" ry="16" fill="var(--paper)" stroke="currentColor" />
      <ellipse cx="22" cy="25" rx="7" ry="16" fill="currentColor" opacity={lit ? 1 : 0.15} />
      <path d="M6 18Q22 13 38 18M6 32Q22 37 38 32" fill="none" stroke="currentColor" />
      <rect x="14" y="7" width="16" height="4" rx="2" />
      <rect x="14" y="39" width="16" height="4" rx="2" />
      {lit && <path d="M16 25 20 29 28 20" stroke="var(--background)" fill="none"
        strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}
