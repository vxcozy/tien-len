import type { BackId } from '../../lib/collection';

const ink = 'oklch(25% 0.044 331)';
const cream = 'oklch(97% 0.03 89)';
const gold = 'oklch(86% 0.14 85)';
const amber = 'oklch(72% 0.14 65)';
const rose = 'oklch(86% 0.08 355)';
const mint = 'oklch(86% 0.11 155)';

const ruby = (
  <>
    <path d="M5 10 16 22 27 10M5 34 16 22 27 34M5 16 16 28 27 16M5 28 16 16 27 28"
      fill="none" stroke={gold} strokeWidth=".6" opacity=".55" />
    <path d="M16 5 19 8 16 11 13 8ZM16 33 19 36 16 39 13 36Z" fill={gold} />
    <path d="M16 9 26 22 16 35 6 22Z" fill="oklch(41% 0.14 23)" stroke={gold} strokeWidth="1.2" />
    <path d="M16 12 23.5 22 16 32 8.5 22Z" fill={gold} />
    <path d="M16 12V22H8.5Z" fill={cream} />
    <path d="M16 32V22H23.5Z" fill={amber} />
    <path d="M16 17 20 22 16 27 12 22Z" fill="oklch(57% 0.21 29)" />
    <path d="M16 19 16 22 13.6 22Z" fill={cream} />
  </>
);

function Blossom() {
  return (
    <>
      {[0, 72, 144, 216, 288].map(angle => (
        <path key={angle} transform={`rotate(${angle})`} d="M0 0Q-7-8-1.5-10L0-8.5 1.5-10Q7-8 0 0Z"
          fill={rose} stroke={cream} strokeWidth=".9" />
      ))}
      <path d="M0-5V0L5-1.6M3 4 0 0-3 4M0 0-5-1.6" stroke="oklch(57% 0.17 355)" fill="none" />
      <circle r="2.3" fill={gold} stroke={ink} strokeWidth=".7" />
    </>
  );
}

const sakura = (
  <>
    <path d="M5 30Q15 28 20 14L26 8M8 35Q9 30 13 26M19 16 18 7"
      stroke={gold} strokeWidth="1.3" fill="none" />
    <path d="M7 18Q3 13 8 12Q11 13 7 18ZM25 26Q29 31 24 32Q21 31 25 26Z" fill={rose} />
    <g transform="translate(22 10) scale(.46)"><Blossom /></g>
    <g transform="translate(10 34) scale(.46)"><Blossom /></g>
    <g transform="translate(16 22) rotate(-12)"><Blossom /></g>
  </>
);

const jade = (
  <>
    <circle cx="16" cy="22" r="10.5" fill={mint} opacity=".2" />
    <g transform="rotate(9 16 22)">
      <path d="M12 37Q14 31 12 25Q14 20 12 15L12 7H16L16 15Q15 20 16 25Q15 31 16 37Z"
        fill={gold} stroke={ink} strokeWidth=".7" />
      <path d="M14 8V36" stroke={cream} strokeWidth=".8" />
      <path d="M11 15H17M11 25H17" stroke={ink} strokeWidth="1.6" />
      <path d="M11 14H17M11 24H17" stroke={mint} />
    </g>
    <path d="M17 17Q22 12 26 13M14 27Q19 22 25 25M13 24Q9 22 8 17" stroke={mint} fill="none" />
    <path fill={mint} d="M19 15Q19 8 25 6Q24 12 19 15ZM20 15Q26 13 27 21Q23 20 20 15Z
      M13 24Q6 23 6 14Q11 16 13 24ZM16 26Q23 25 25 34Q19 32 16 26ZM16 27Q19 32 15 37Q13 31 16 27Z" />
  </>
);

const moon = (
  <>
    <g fill={cream}>
      <path d="M16 5 17 8 20 9 17 10 16 13 15 10 12 9 15 8ZM23 14 24 17 27 18 24 19 23 22 22 19 19 18 22 17Z" />
      <circle cx="8" cy="11" r="1" />
      <circle cx="23" cy="9" r=".8" />
    </g>
    <path d="M15 12A10 10 0 1 0 26 24A8.5 8.5 0 0 1 15 12Z" fill={gold} stroke={cream} />
    <path d="M8 22Q10 30 19 30Q10 32 8 22Z" fill={amber} />
    <path d="M6 33Q10 31 14 33T26 33M9 36Q13 34 17 36T23 36M14 38H18"
      fill="none" stroke="oklch(79% 0.1 250)" strokeWidth="1.2" />
  </>
);

// Plain paths keep repeated cards independent, even across multiple SVGs in a hand.
const designs = {
  ruby: { ground: 'oklch(56% 0.2 31)', trim: gold, art: ruby },
  sakura: { ground: 'oklch(47% 0.15 355)', trim: rose, art: sakura },
  jade: { ground: 'oklch(39% 0.07 171)', trim: mint, art: jade },
  moon: { ground: 'oklch(31% 0.09 273)', trim: gold, art: moon },
} satisfies Record<BackId, { ground: string; trim: string; art: React.ReactNode }>;

export function CardBack({ back }: { back: BackId }) {
  const id = Object.hasOwn(designs, back) ? back : 'ruby';
  const { ground, trim, art } = designs[id];
  return (
    <svg viewBox="0 0 32 44" width="100%" height="auto" style={{ display: 'block' }}
      aria-hidden="true" focusable="false" data-back={id} strokeLinejoin="round" strokeLinecap="round">
      <rect width="32" height="44" rx="5" fill={ink} />
      <rect x="1" y="1" width="30" height="42" rx="4" fill={cream} />
      <rect x="2.5" y="2.5" width="27" height="39" rx="2.5" fill={ground} />
      <path d="M7 4H25Q25 7 28 7V37Q25 37 25 40H7Q7 37 4 37V7Q7 7 7 4Z"
        stroke={trim} strokeWidth=".85" fill="none" />
      {art}
    </svg>
  );
}
