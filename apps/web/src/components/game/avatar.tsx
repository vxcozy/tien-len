import type { ReactNode } from 'react';
import type { PortraitId } from '../../lib/collection';

export type AvatarMood = 'idle' | 'leading' | 'last-card' | 'worried' | 'shocked' | 'passed' | 'happy';

interface AvatarProps {
  name: string;
  portrait?: PortraitId;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  mood?: AvatarMood;
}

const ink = '#391c30';
const cream = '#fff5d8';
const blush = '#ff7883';
const gold = '#ffc344';
const dusk = '#32335a';
const persimmon = '#ef6b2b';

// A broad jaw, pointed tufts or a rounded muzzle give each silhouette its own read at 44px.
const crew = {
  pig: { name: 'You', fur: '#ffad97', scarf: '#159e9d',
    face: 'M6 35C6 19 18 12 32 12S58 19 58 35C64 48 52 56 32 56S0 48 6 35' },
  cat: { name: 'Minh', fur: gold, scarf: '#f04b41',
    face: 'M6 29Q10 14 27 14L24 10Q32 10 35 14L41 11L40 15Q55 17 58 29L62 34L58 35L62 42L56 41Q53 55 32 55T8 41L2 42L6 35L2 34Z' },
  panda: { name: 'Linh', fur: cream, scarf: '#35b986',
    face: 'M5 37Q7 13 32 13T59 37C62 51 48 56 32 56S2 51 5 37' },
  fox: { name: 'Duc', fur: '#ff8233', scarf: '#2877c4',
    face: 'M9 28Q13 16 26 15L24 11L32 14L39 10L38 15Q52 17 55 28L62 32L57 35L62 40L56 41Q53 50 32 56Q11 50 8 41L2 40L7 35L2 32Z' },
  rabbit: { name: 'Hoa', fur: '#fff3ec', scarf: '#e85082',
    face: 'M10 33Q12 17 32 17T54 33C65 46 55 56 32 56S-1 46 10 33' },
  seal: { name: 'Tuan', fur: '#cceaff', scarf: '#f49730',
    face: 'M5 39C10 20 16 13 32 13S54 20 59 39C63 53 49 56 32 56S1 53 5 39' },
  otter: { name: 'Mai', fur: '#ba6c44', scarf: '#23b0c6',
    face: 'M6 37Q9 16 27 15L26 11L33 14L40 11L39 16Q56 18 58 37C63 50 48 56 32 56S1 50 6 37' },
  puppy: { name: 'Nam', fur: '#ffedc8', scarf: '#9967d3',
    face: 'M8 35Q6 15 30 14Q34 9 42 11L39 15Q57 17 56 35C63 49 48 56 32 56S1 49 8 35' },
};
type Animal = keyof typeof crew;
const animals = Object.keys(crew) as Animal[];

// The solo opponents shuffle seats. Use the same portrait in the lobby,
// at the table and in the standings, even when the order changes.
function portrait(name: string): Animal {
  const key = name.trim().normalize().toLowerCase();
  const solo = animals.find(animal => crew[animal].name.toLowerCase() === key);
  if (solo) return solo;
  const hash = Array.from(key).reduce((n, c) => Math.imul(n, 31) + c.codePointAt(0)!, 0) >>> 0;
  return animals[((hash ^ (hash >>> 8)) >>> 0) % animals.length];
}

function Mirror({ children }: { children: ReactNode }) {
  return <>{children}<g transform="translate(64 0) scale(-1 1)">{children}</g></>;
}

function Ears({ animal }: { animal: Animal }) {
  switch (animal) {
    case 'pig':
      return <>
        <path d="M9 33Q-6 5 7 9Q18 11 22 19Z" />
        <path d="M8 26L5 14Q13 15 16 20Z" fill="#e55e66" stroke="none" />
        <path d="M4 12L9 13" stroke={cream} />
      </>;
    case 'rabbit':
      return <>
        <path d="M17 28C-3 4 14-12 26 21Z" />
        <path d="M18 23C8 7 15 1 22 21Z" fill={blush} stroke="none" />
      </>;
    case 'cat':
    case 'fox':
      return <>
        <path d="M7 31Q-3 -4 7 4Q20 10 24 19Z" />
        <path d="M8 23L6 9L18 18Z" fill={animal === 'fox' ? dusk : '#ee784a'} stroke="none" />
        <path d="M10 24L9 18L12 20L13 16L16 20" fill={cream} stroke="none" />
      </>;
    case 'panda':
      return <>
        <circle cx="12" cy="17" r="10" fill={dusk} />
        <path d="M5 16Q7 9 13 10" fill="none" stroke="#787ba5" />
      </>;
    case 'otter':
      return <>
        <circle cx="11" cy="23" r="8" />
        <circle cx="11" cy="23" r="4.5" fill="#79353a" stroke="none" />
      </>;
    case 'puppy':
      return <>
        <path d="M22 16C11 7 -2 18 2 39Q7 52 15 40Z" fill="#a64721" />
        <path d="M6 33Q5 19 15 17Q10 23 6 33" stroke="none" fill="#f99e49" />
      </>;
    case 'seal':
      return null;
  }
}

function Markings({ animal }: { animal: Animal }) {
  switch (animal) {
    case 'cat':
      return <>
        <path d="M39 17C47 18 56 24 55 31Q50 27 45 29Q38 26 39 17Z" fill="#834334" />
        <path d="M20 18Q27 31 26 16ZM29 15Q32 35 35 15ZM38 16Q37 31 44 18Z" fill={persimmon} />
        <path d="M9 39Q24 40 32 33Q40 40 55 39Q53 53 32 54Q11 53 9 39" fill={cream} />
        <Mirror><path d="M13 40L1 38M13 44L3 47" stroke={ink} strokeWidth="1.6" /></Mirror>
      </>;
    case 'fox':
      return <>
        <path fill={cream} d="M5 33Q18 33 32 41Q46 33 59 33L54 36L59 39L54 40Q49 50 32 55Q15 50 10 40L5 39L10 36Z" />
        <Mirror><path d="M15 25Q18 18 23 24L22 25Z" fill={cream} /></Mirror>
      </>;
    case 'panda':
      return <Mirror><ellipse cx="19" cy="34" rx="9" ry="11" transform="rotate(32 19 34)" fill={dusk} /></Mirror>;
    case 'puppy':
      return <path d="M13 25C29 1 34 43 18 43Q7 41 13 25" fill="#ef923d" />;
    case 'otter':
    case 'seal':
      return <Mirror>
        <path d="M32 38Q22 32 15 41L9 38Q11 54 32 55Z" fill={cream} />
        <path d="M15 41L3 39M15 45L5 48" stroke={ink} strokeWidth="1.7" />
        <circle cx="22" cy="43" r="1.3" fill="#a36251" />
        <circle cx="19" cy="46" r="1" fill="#a36251" />
      </Mirror>;
    default:
      return null;
  }
}

function FlowerCrown() {
  const flower = 'M-3-4C-3-11 5-10 4-4C11-5 10 3 5 3C8 9 0 11 0 6C-4 11-10 6-5 2C-11 1-9-7-3-4Z';
  return (
    <g strokeWidth="1.7">
      <Mirror>
        <path d="M26 17Q15 16 14 6Q23 6 26 17ZM22 18Q15 13 9 21Q17 26 22 18Z"
          fill="oklch(76% 0.14 153)" />
        <g transform="translate(19 16) rotate(-17) scale(.8)">
          <path d={flower} fill={cream} />
          <circle r="3.2" fill={gold} />
        </g>
      </Mirror>
      <g transform="translate(32 12)">
        <path d={flower} fill="oklch(72% 0.18 357)" />
        <path d="M0-6V0L6-2M4 5 0 0-4 5M0 0-6-2" stroke={cream} fill="none" />
        <circle r="3.6" fill={gold} />
        <circle cx="-1" cy="-1" r="1.3" fill={cream} stroke="none" />
      </g>
    </g>
  );
}

function Headwear({ animal }: { animal: Animal }) {
  if (animal === 'seal') {
    // A ribbed fisherman's watch cap.
    return <g transform="rotate(9 32 17)">
      <path d="M12 19Q15 -1 36 5Q48 5 52 19" fill="#227aab" />
      <path d="M23 16Q24 10 30 6M35 7Q40 9 40 16" stroke="#79e6e0" fill="none" />
      <path d="M9 22L11 15Q31 7 53 15L55 22Q31 16 9 22" fill="#36bfc1" />
      <path d="M15 17Q30 12 42 15" stroke="#b3f9eb" fill="none" />
      <circle cx="46" cy="18" r="5" fill={gold} strokeWidth="1.6"/>
    </g>;
  }
  if (animal === 'fox') {
    return <g transform="rotate(-18 32 15)">
      <path d="M13 18L31 3Q33 1 36 4L54 18Q32 13 13 18" fill={gold}/>
      <path d="M24 12L33 5L40 11" fill="none" stroke="#fff5a4" />
      <path d="M12 19Q32 13 54 19" fill="none" stroke="#a23627" strokeWidth="3"/>
    </g>;
  }
  if (animal === 'otter') {
    return <g transform="rotate(-18 32 16)">
      <path d="M8 21Q30 6 54 20" stroke={ink} strokeWidth="5" fill="none" />
      <Mirror>
        <circle cx="23" cy="15" r="8.5" fill={gold}/>
        <circle cx="23" cy="15" r="5.8" fill="#285982" strokeWidth="1.3"/>
        <path d="M19 15L23 11M22 18L26 14" stroke="#93ffff" strokeWidth="2" />
      </Mirror>
    </g>;
  }
  if (animal === 'puppy') {
    return <g transform="rotate(18 32 14)">
      <path d="M13 18Q22 -2 42 8L50 17Z" fill="#df3948"/>
      <path d="M26 13Q29 9 34 7M34 6V3" stroke={gold}/>
      <path d="M21 17Q33 11 52 16Q60 23 41 22Z" fill="#ff7043"/>
    </g>;
  }
  if (animal === 'pig') {
    return (
      <g transform="rotate(-12 32 16)">
        <path d="M19 18Q8 8 25 5Q52 1 45 18Z" fill={cream} />
        <path d="M18 12Q25 16 45 8L44 18L20 19Z" stroke="none" fill="#dfc6af" />
        <path d="M18 16Q32 12 46 16L44 21Q32 18 20 21Z" fill={dusk} />
        <path d="M32 9v9m-4-4q4 7 8 0" stroke={gold} strokeWidth="2.3" fill="none" />
      </g>
    );
  }
  if (animal === 'panda') {
    return <g transform="rotate(12 32 16)">
      <path fill="#6bd56f" d="M32 17Q17 17 18 6Q32 4 32 17Q32 1 46 2Q46 16 32 17Z"/>
      <path d="M24 10L32 17L41 7" fill="none" stroke="#d4fa81" strokeWidth="2" />
    </g>;
  }
  if (animal === 'rabbit') {
    return (
      <g fill={blush} strokeWidth="1.6">
        <path d="M12 16C11 7 21 8 20 16C29 15 27 25 20 23C21 31 10 29 12 23C3 24 4 14 12 16Z" />
        <circle cx="16" cy="19" r="3.5" fill={gold} />
      </g>
    );
  }
  return null;
}

function Eyes({ mood, animal }: { mood: AvatarMood; animal: Animal }) {
  const panda = animal === 'panda';
  const line = panda ? cream : ink;
  const smile = <path d="M15 35Q20 26 25 35" stroke={line} strokeWidth="3.6" fill="none" />;
  if (mood === 'happy') return <Mirror>{smile}</Mirror>;
  if (mood === 'passed') {
    return <Mirror><path d="M15 33q5 5 10 0" stroke={line} strokeWidth="3" fill="none" /></Mirror>;
  }

  const startled = mood === 'shocked';
  const eye = (
    <g>
      {startled && <circle cx="20" cy="34" r="7" fill={cream} stroke={ink} strokeWidth="1.6" />}
      <ellipse cx="20" cy="34" rx="5.3" ry="6.4" fill={ink}
        stroke={panda ? cream : 'none'} strokeWidth="1.3" />
      {mood === 'last-card'
        ? <path fill={gold} d="M20 28L21.5 32.5L25 34L21.5 35.5L20 40L18.5 35.5L15 34L18.5 32.5Z" />
        : <>
          <path d="M16 35Q20 39 24 35Q20 43 16 35" fill="#bb6036" />
          <circle cx="18.3" cy="31.5" r="2.15" fill="white" />
          <circle cx="22" cy="35" r=".95" fill={cream} />
        </>}
      {mood === 'idle' && animal === 'cat' && <path d="M14 24L23 27" stroke={ink} strokeWidth="2.2" />}
      {mood === 'idle' && animal === 'rabbit' && <path d="M16 31L13 28" stroke={ink} strokeWidth="2.3" />}
      {mood === 'worried' && <path d="M15 27q5 0 8-4" fill="none" stroke={line} strokeWidth="2.8" />}
    </g>
  );
  return mood === 'leading'
    ? <>{eye}<g transform="translate(64 0) scale(-1 1)">{smile}</g></>
    : <Mirror>{eye}</Mirror>;
}

function Muzzle({ animal, mood }: { animal: Animal; mood: AvatarMood }) {
  const pig = animal === 'pig';
  return (
    <>
      <g transform={pig ? 'translate(0 4)' : undefined} fill={ink} strokeWidth="2.6">
        {mood === 'shocked' ? <ellipse cx="32" cy="46" rx="3" ry="4" />
          : mood === 'happy' || mood === 'last-card' ? (
            <>
              <path d="M25 43Q32 45 39 43Q38 52 32 52T25 43" />
              <path d="M28 49Q32 46 36 49Q32 54 28 49" fill={blush} stroke="none" />
            </>
          ) : (
            <path fill="none" d={mood === 'worried' ? 'M28 47Q32 42 36 47'
              : mood === 'passed' ? 'M29 46h6' : 'M25 44Q28 49 32 44Q36 49 39 44'} />
          )}
      </g>
      {mood === 'idle' && animal === 'puppy' && (
        <path d="M28 46Q32 44 36 46Q35 56 30 51Z" fill={blush} strokeWidth="1.6" />
      )}
      {mood === 'idle' && animal === 'cat' && (
        <path d="M33 45L36 50L39 45Z" fill="white" strokeWidth="1.1" />
      )}
      {pig ? (
        <>
          <ellipse cx="32" cy="41" rx="10" ry="7" fill={blush} />
          <path d="M26 38Q31 34 36 37" stroke="#ffcfaa" fill="none" strokeWidth="2" />
          <path d="M28 40v3m8-3v3" strokeWidth="3.5" />
        </>
      ) : <path d="M28 39Q32 37 36 39Q32 46 28 39" fill={animal === 'rabbit' ? blush : ink} />}
    </>
  );
}

export function Avatar({ name, portrait: selected, size = 'md', className = '', mood = 'idle' }: AvatarProps) {
  const px = { sm: 44, md: 56, lg: 76 }[size];
  const override = selected === 'flower-pig' ? 'pig' : selected;
  const animal = override && animals.includes(override) ? override : portrait(name);
  const { face, scarf, fur } = crew[animal];

  return (
    <svg aria-hidden="true" focusable="false" width={px} height={px} viewBox="-2 -2 68 68"
      data-animal={animal} data-mood={mood} data-portrait={override === animal ? selected : undefined}
      className={`harbor-avatar shrink-0 ${className}`}>
      <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M11 60Q11 44 32 45Q53 44 53 60Q32 68 11 60Z" fill={scarf} />
        <path d="M16 55Q32 65 48 55" fill="none" stroke={cream} strokeWidth="2" />
        <path d="M31 56L37 59L32 65L27 59Z" fill={gold} strokeWidth="1.5" />
        <g className="harbor-avatar-head" fill={fur}>
          {animal === 'rabbit' ? <>
            <Ears animal={animal} />
            <path d="M37 20C41 -3 61 4 59 15Q57 21 48 13L46 23" />
            <path d="M42 18Q47 6 54 13Q48 11 46 22" fill={blush} stroke="none" />
          </> : <Mirror><Ears animal={animal} /></Mirror>}
          <path d={face} />
          <g stroke="none">
            <path d="M9 33Q16 9 43 19Q18 18 9 33" fill="#fffbe2" opacity=".65" />
            <Markings animal={animal} />
            <path d="M6 37Q15 56 41 49Q54 46 57 37Q57 51 32 55Q8 54 6 37" fill="#953046" opacity=".16" />
            <Mirror>
              <ellipse cx="14" cy="42" rx="5" ry="3" fill={blush} opacity=".86" />
              <path d="M12 42L13 41M15 42L16 41" stroke="#ffd7ac" strokeWidth="1.2" />
            </Mirror>
            <Eyes mood={mood} animal={animal} />
          </g>
          <Muzzle animal={animal} mood={mood} />
          {selected === 'flower-pig' ? <FlowerCrown /> : <Headwear animal={animal} />}
        </g>
        <Mirror>
          <path d="M5 55Q6 47 14 49Q21 50 19 58Q17 64 8 61Q4 59 5 55Z"
            fill={animal === 'panda' ? dusk : fur} strokeWidth="1.9" />
          <path d="M6 56Q10 61 18 55Q17 61 11 60Q7 60 6 56" fill={ink} opacity=".18" stroke="none" />
          <path d="M10 60L10 57M14 61L14 58" strokeWidth="1.6" />
          <path d="M9 53L12 52" stroke={cream} opacity=".75" />
        </Mirror>
        {mood === 'worried' && (
          <path d="M9 17Q-2 32 9 32Q18 32 9 17" fill="oklch(83% 0.09 215)" strokeWidth="1.8" />
        )}
      </g>
    </svg>
  );
}
