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

const ink = 'oklch(25% 0.044 331)';
const cream = 'oklch(97% 0.03 89)';
const blush = 'oklch(73% 0.15 19)';
const gold = 'oklch(86% 0.14 85)';
const dusk = 'oklch(37% 0.064 274)';
const lagoon = 'oklch(53% 0.08 201)';
const persimmon = 'oklch(69% 0.16 41)';

const crew = {
  pig: { name: 'You', fur: 'oklch(87% 0.068 28)', sky: lagoon },
  cat: { name: 'Minh', fur: gold, sky: dusk },
  panda: { name: 'Linh', fur: cream, sky: persimmon },
  fox: { name: 'Duc', fur: persimmon, sky: lagoon },
  rabbit: { name: 'Hoa', fur: cream, sky: 'oklch(55% 0.13 349)' },
  seal: { name: 'Tuan', fur: 'oklch(87% 0.05 235)', sky: dusk },
  otter: { name: 'Mai', fur: 'oklch(68% 0.1 55)', sky: lagoon },
  puppy: { name: 'Nam', fur: cream, sky: 'oklch(56% 0.12 287)' },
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
        <path d="M9 30Q-1 9 8 10Q19 10 23 20Z" />
        <path d="M10 24L7 15L17 19Z" fill={blush} stroke="none" />
      </>;
    case 'rabbit':
      return <>
        <path d="M14 26C-1 0 21 -9 27 19Z" />
        <path d="M19 20Q13 9 16 8Q19 7 22 19Z" fill={blush} stroke="none" />
      </>;
    case 'cat':
    case 'fox':
      return <>
        <path d="M7 32L7 9Q8 4 13 8L26 18Z" />
        <path d="M11 23L11 12L21 19Z" fill={animal === 'fox' ? ink : blush} stroke="none" />
      </>;
    case 'panda':
      return <circle cx="13" cy="18" r="10" fill={dusk} />;
    case 'otter':
      return <circle cx="10" cy="27" r="7" strokeWidth="4" fill={ink} stroke={crew.otter.fur} />;
    case 'puppy':
      return <path d="M24 18C12 4 1 17 1 34Q3 48 15 39Z" fill={persimmon} />;
    case 'seal':
      return null;
  }
}

function Markings({ animal }: { animal: Animal }) {
  switch (animal) {
    case 'cat':
      return <>
        <path d="M22 18Q26 30 27 17ZM29 16Q32 35 35 16ZM37 17Q38 30 42 18Z" fill={persimmon} />
        <Mirror><path d="M6 38l8 2m-6 6 6-2" stroke={ink} strokeWidth="2" /></Mirror>
      </>;
    case 'fox':
      return <path fill={cream} d="M4 35Q18 33 32 44Q46 33 60 35L55 42L59 43Q32 69 5 43L9 42Z" />;
    case 'panda':
      return <Mirror><ellipse cx="19" cy="34" rx="9" ry="11" transform="rotate(32 19 34)" fill={dusk} /></Mirror>;
    case 'puppy':
      return <path d="M15 21C33 7 31 43 18 43Q3 41 15 21" fill={gold} />;
    case 'otter':
    case 'seal':
      return <>
        <Mirror>
          <ellipse cx="26" cy="44" rx="10" ry="8" fill={cream} />
          <path d="M13 41l-9-2m9 6-7 2" stroke={ink} strokeWidth="2" />
        </Mirror>
        {animal === 'seal' && <Mirror><circle cx="22" cy="46" r="1.4" fill={ink} /></Mirror>}
      </>;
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
  if (animal === 'pig' || animal === 'seal') {
    return (
      <g transform="rotate(-12 32 16)">
        <path d="M19 18Q8 8 25 5Q52 1 45 18Z" fill={cream} />
        <path d="M18 16Q32 12 46 16L44 21Q32 18 20 21Z" fill={dusk} />
        <path d="M32 9v9m-4-4q4 7 8 0" stroke={gold} strokeWidth="2.3" fill="none" />
      </g>
    );
  }
  if (animal === 'panda') {
    return <path fill="oklch(78% 0.14 151)" d="M32 16Q19 16 20 6Q32 6 32 16Q32 3 44 3Q44 15 32 16Z" />;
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

function Eyes({ mood, panda }: { mood: AvatarMood; panda: boolean }) {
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
      <ellipse cx="20" cy="34" rx="4.6" ry="5.8" fill={ink}
        stroke={panda ? cream : 'none'} strokeWidth="1.3" />
      {mood === 'last-card'
        ? <path fill={gold} d="M20 28L21.5 32.5L25 34L21.5 35.5L20 40L18.5 35.5L15 34L18.5 32.5Z" />
        : <circle cx="18.5" cy="32" r="1.9" fill="white" />}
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
      {pig ? (
        <>
          <ellipse cx="32" cy="41" rx="10" ry="7" fill={blush} />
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
  const { sky, fur } = crew[animal];

  return (
    <svg aria-hidden="true" focusable="false" width={px} height={px} viewBox="0 0 64 64"
      data-animal={animal} data-mood={mood} data-portrait={override === animal ? selected : undefined}
      className={`harbor-avatar shrink-0 rounded-full border-2 border-white/80 shadow-md ${className}`}>
      <circle cx="32" cy="32" r="32" fill={sky} />
      <path d="M0 30Q15 24 32 30T64 30V50H0Z" opacity=".22" fill={cream} />
      <g fill={fur} stroke={ink} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
        <path d="M10 67Q12 49 32 50T54 67Z" fill={dusk} />
        <path d="M12 55L32 64L52 55" fill="none" stroke={cream} strokeWidth="4" />
        <circle cx="32" cy="61" r="4" fill={gold} />
        <g className="harbor-avatar-head">
          <Mirror><Ears animal={animal} /></Mirror>
          <path d="M6 37C6 23 17 15 32 15S58 23 58 37C58 50 48 58 32 58S6 50 6 37Z" />
          <g stroke="none">
            <path d="M9 41Q32 63 55 41Q52 56 32 56T9 41" fill={ink} opacity=".1" />
            <Markings animal={animal} />
            <Mirror><ellipse cx="15" cy="43" rx="4.8" ry="3" fill={blush} /></Mirror>
            <Eyes mood={mood} panda={animal === 'panda'} />
          </g>
          <Muzzle animal={animal} mood={mood} />
          {selected === 'flower-pig' ? <FlowerCrown /> : <Headwear animal={animal} />}
        </g>
        {mood === 'worried' && (
          <path d="M9 17Q-2 32 9 32Q18 32 9 17" fill="oklch(83% 0.09 215)" strokeWidth="1.8" />
        )}
      </g>
    </svg>
  );
}
