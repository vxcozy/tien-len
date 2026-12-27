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

const moonlit = (
  <>
    <path d="M16 5Q16.5 9 20 10Q16.5 11 16 15Q15.5 11 12 10Q15.5 9 16 5Z
      M7 8 8 10 10 11 8 11.5 7 13 6.5 11.5 5 11 6.5 10ZM25 8 26 10 27 11 26 11.5 25 13 24 11.5 22 11 24 10Z"
      fill={cream} />
    {/* The cusps meet at the cleft and point of the heart. */}
    {['translate(0)', 'translate(32 0) scale(-1 1)'].map(transform => (
      <g key={transform} transform={transform}>
        <path d="M16 17C12 8 2 15 6.5 23Q8 26 16 32C9 23 8 15 16 17Z" fill={gold} />
        <path d="M6.5 20C5 14 12 11 15 16Q9 12 6.5 20Z" fill={cream} />
        <path d="M7 23Q11 27 13 27.5L16 32Q9 27 7 23Z" fill={amber} />
        <path d="M7 28Q8 33 14 34Q8 35 7 28Z" fill={rose} />
        <circle cx="10" cy="37" r=".8" fill={cream} />
      </g>
    ))}
    <path d="M16 20C13 16 10 21 16 25C22 21 19 16 16 20Z" fill={rose} />
    <path d="M16 33 17 35 19 36 17 37 16 39 15 37 13 36 15 35Z" fill={gold} />
  </>
);

const lotus = (
  <>
    <circle cx="16" cy="18" r="9" fill={gold} opacity=".22" />
    <circle cx="16" cy="18" r="7" fill={gold} />
    <path d="M16 5 17 8 16 10 15 8ZM6 11 7 14 6 15 5 14ZM26 11 27 14 26 15 25 14Z" fill={cream} />
    <g stroke={ink} strokeWidth=".9">
      <path d="M16 29Q6 26 8 15Q16 18 16 29Q26 26 24 15Q16 18 16 29Z" fill={rose} />
      <path d="M16 29Q7 22 16 12Q25 22 16 29Z" fill={cream} />
      <path d="M16 29Q7 31 5 21Q13 21 16 29Q19 21 27 21Q25 31 16 29Z" fill="oklch(65% 0.21 355)" />
    </g>
    <path d="M16 28Q11 23 16 17Q21 23 16 28ZM7 23 14 28Q9 27 7 23ZM25 23 18 28Q23 27 25 23Z" fill={rose} />
    <path d="M6 31H13L16 32 19 31H26M10 34H22M14 37H18" fill="none" stroke={gold} strokeWidth="1.3" />
  </>
);

const koi = (
  <>
    <path d="M6 18Q6 9 16 6M26 16Q27 23 21 24M6 26Q6 31 10 32M22 37 25 35"
      fill="none" stroke={mint} strokeWidth="1.3" />
    <circle cx="9" cy="8" r="1.3" fill={gold} />
    <circle cx="25" cy="7" r="1" fill={cream} />
    <path d="M13 14Q6 13 6 21L13 19ZM17 17Q17 24 23 20L21 15Z
      M16 26Q11 29 9 37Q16 35 17 31Q20 35 26 32Q22 26 16 26Z"
      fill={amber} stroke={gold} />
    <path d="M22 9C17 7 9 13 10 20C10 24 15 26 16 29C20 25 14 23 18 19C22 16 26 11 22 9Z"
      fill={cream} stroke={gold} />
    <path d="M15 11Q18 8 21 9Q24 13 20 14Q16 15 15 11ZM10 18Q13 15 15 18T18 19
      Q16 21 17 23Q11 24 10 18ZM14 26 17 25 16 29Z" fill="oklch(62% 0.21 30)" />
    <circle cx="21" cy="12" r="1.2" fill={ink} />
    <path d="M12 34 16 28 22 31" fill="none" stroke={cream} />
  </>
);

const dragon = (
  <>
    <path d="M17 16 26 13 24 18 27 18 24 23 26 25 19 25ZM10 26 5 27 8 30 6 32 12 34Z" fill={amber} />
    <path d="M16 15C28 16 26 26 15 27S9 37 20 34Q24 33 26 29Q25 38 15 38
      C3 38 2 24 15 22Q23 21 15 18Z" fill={gold} />
    <path d="M19 17Q29 23 15 25C6 26 6 35 15 36" fill="none" stroke={cream} strokeWidth="1.2" />
    <path d="M12 13 9 6 14 10 15 6 17 10 24 6 20 11 26 10 19 16Z" fill={amber} />
    <path d="M6 13 10 13Q13 8 19 12L23 11 19 15 20 20 15 17 13 19 12 16 7 17Z"
      fill={gold} stroke={ink} strokeWidth=".9" />
    <path d="M12 12 17 12 15 14Z" fill={ink} />
    <circle cx="8.5" cy="14.5" r=".8" fill={ink} />
    <path d="M7 16Q5 20 10 19T14 21" fill="none" stroke={cream} />
    <circle cx="8" cy="22.5" r="1.8" fill={cream} stroke={gold} />
    <path d="M20 28 21 30 23 31 21 32 20 34 19 32 17 31 19 30Z" fill={cream} />
  </>
);

// Plain paths keep repeated cards independent, even across multiple SVGs in a hand.
const designs = {
  ruby: { ground: 'oklch(56% 0.2 31)', trim: gold, art: ruby },
  sakura: { ground: 'oklch(47% 0.15 355)', trim: rose, art: sakura },
  jade: { ground: 'oklch(39% 0.07 171)', trim: mint, art: jade },
  moon: { ground: 'oklch(31% 0.09 273)', trim: gold, art: moon },
  moonlit: { ground: 'oklch(24% .073 273)', trim: gold, art: moonlit },
  lotus: { ground: 'oklch(33% 0.12 307)', trim: gold, art: lotus },
  koi: { ground: 'oklch(38% 0.075 233)', trim: gold, art: koi },
  dragon: { ground: 'oklch(35% 0.13 22)', trim: gold, art: dragon },
} satisfies Record<BackId, { ground: string; trim: string; art: React.ReactNode }>;

export function CardBack({ back }: { back: BackId }) {
  const id = Object.hasOwn(designs, back) ? back : 'ruby';
  const { ground, trim, art } = designs[id];
  return (
    <svg viewBox="0 0 32 44" width="100%" style={{ display: 'block', height: 'auto' }}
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
