import type { TableReaction } from '@tienlen/shared';

type Kind = TableReaction['kind'];
export const reactionLabels: Record<Kind, string> = {
  laugh: 'Laugh', tease: 'Tease', clap: 'Clap',
  wave: 'Wave', wow: 'Wow', nice: 'Nice!',
  oops: 'Oops', thanks: 'Thanks', thinking: 'Hmm…',
  fire: 'On fire', cheers: 'Cheers', gg: 'Good game',
};

function Pig({ kind }: { kind?: Kind }) {
  return (
    <svg viewBox="0 0 52 48" width="38" height="36" aria-hidden="true">
      <g stroke="#752941" strokeWidth="2" strokeLinejoin="round">
        <path d="M8 21Q1 8 7 5T22 13M44 21Q51 8 45 5T30 13" fill="#ff8aa4" />
        <path fill="#ffbcc1" d="M26 7C9 7 5 20 5 28C5 48 47 48 47 28C47 20 43 7 26 7Z" />
        <path d="M9 28h5m24 0h5" stroke="#f67589" strokeWidth="4" strokeLinecap="round" />
        <g fill="none" strokeWidth="2.8" strokeLinecap="round">
          {kind === 'laugh' ? <path d="m13 16 7 3-7 3m26-6-7 3 7 3" /> :
            <path d={kind === 'tease' ? 'M16 17v4m15-1q4-5 8 0' : 'M16 17v4m20-4v4'} />}
          <path d="M20 33q6 6 12 0" />
        </g>
        {kind === 'laugh' && <path fill="#9e2846" d="M18 32q8 3 16 0-8 17-16 0Z" />}
        {kind === 'tease' && <path fill="#ff456e" d="M24 36q4 0 8-3 2 11-8 7Z" />}
        <ellipse cx="26" cy="27" rx="9" ry="5" fill="#ff91a7" />
        <path d="M23 26v2m6-2v2" strokeWidth="3" strokeLinecap="round" />
        {kind === 'clap' && <>
          <path fill="#ffa5ad" d="M12 44q-1-14 9-11l6 6q4 6-15 5Zm28 0q1-14-9-11l-6 6q-4 6 15 5Z" />
          <path d="M26 4V0m-5 6-4-5m14 5 4-5" stroke="#ffdf73" strokeWidth="3" />
        </>}
      </g>
    </svg>
  );
}

const ink = 'oklch(30% .08 302)';
const cream = 'oklch(98% .05 97)';
const mango = 'oklch(86% .14 83)';
const coral = 'oklch(73% .16 32)';
const jade = 'oklch(81% .12 167)';
const lilac = 'oklch(78% .12 301)';

function Illustration({ kind }: { kind: Kind }) {
  switch (kind) {
    case 'wave': return <>
      <path d="M13 31 5 39m15-4-4 8m16-8 4 8m3-12 8 8M13 27Q6 24 8 16m30 11 6-6"
        stroke={coral} strokeWidth="4" />
      <g className="sticker-accent" fill={coral}>
        <path d="M5 5 9 12 15 5C23 26-4 26 5 5Z" />
        <path d="M22 5 20 9m7 1-4 3" stroke={mango} />
      </g>
      <path fill={coral} d="M42 26Q35 20 41 13L44 18 50 14Q52 25 42 26Z" />
      <ellipse fill={coral} cx="26" cy="29" rx="17" ry="10" />
      <path fill={cream} d="M12 32Q26 27 40 32Q26 43 12 32Z" stroke="none" />
      <path d="M19 24v2m14-2v2m-11 4q4 5 8 0" fill="none" strokeWidth="3" />
    </>;
    case 'wow': return <>
      <path fill={mango} d="M7 21 2 15 13 14 12 5 21 10 27 2 31 10 42 6 40 15 50 17 44 24 50 32 40 34 39 43 31 39 26 46 20 39 10 42 12 33 3 32Z" />
      <ellipse fill={cream} cx="26" cy="29" rx="15" ry="11" stroke="none" />
      <g fill={cream}><circle cx="18" cy="21" r="6" /><circle cx="34" cy="21" r="6" /></g>
      <path d="M18 20v2m16-2v2" strokeWidth="4" />
      <ellipse className="sticker-accent" fill={coral} cx="26" cy="32" rx="5" ry="6" />
    </>;
    case 'nice': return <>
      <path fill={mango} d="M26 3Q29 2 33 16L48 19Q50 21 37 30L40 44Q38 46 26 38Q11 47 12 43L15 30Q-1 20 5 18L19 16Q23 2 26 3Z" />
      <path d="M19 21v3m10 0 6-3m-14 7q5 7 10 0" strokeWidth="3" fill="none" />
      <path className="sticker-accent" fill={cream} stroke="none" d="M42 1Q42 7 49 9Q42 10 42 17Q41 10 35 9Q41 7 42 1ZM8 3 11 8 8 13 5 8Z" />
    </>;
    case 'oops': return <>
      <path fill={lilac} d="M12 27Q8 16 17 10L26 3 35 10Q44 16 40 27L45 38Q42 44 36 37Q33 48 26 39Q19 48 16 37Q7 44 7 38Z" />
      <path d="m15 19 6 3-6 2m22-5-6 3 6 2M21 32q5-6 10 0" fill="none" strokeWidth="3" />
      <path className="sticker-accent" d="M43 3Q55 18 44 18Q35 18 43 3Z" fill={jade} />
    </>;
    case 'thanks': return <>
      <path d="M10 35Q-3 17 10 15Q9 6 19 9Q26-2 33 9Q43 6 42 15Q55 17 42 35Z" fill={lilac} />
      <path d="M10 15 23 33 19 9M42 15 29 33 33 9" fill="none" />
      <g className="sticker-accent">
        <circle cx="26" cy="26" r="12" fill={cream} />
        <path d="M19 24q2-4 4 0m6 0q2-4 4 0m-11 4q4 5 8 0" fill="none" />
      </g>
      <path d="M5 30Q26 40 47 30Q39 45 26 44T5 30Z" fill={coral} />
    </>;
    case 'thinking': return <>
      <path fill={jade} d="M12 36Q9 46 18 42L23 36 28 42Q37 46 34 36Z" />
      <path fill="oklch(61% .12 174)" d="M3 34Q4 12 21 13T39 34Z" />
      <path d="M13 16 12 24 20 29 28 24 27 16M7 33 12 24M20 29V34" fill="none" />
      <path fill={jade} d="M22 32C34 28 27 20 39 20C54 20 51 38 40 38H8L4 32Z" />
      <path d="M39 26v1m4 5 4-1" strokeWidth="3" />
      <path className="sticker-accent" d="M32 7c1-6 11-5 10 0q0 3-5 4v1m0 5v.1" fill="none" stroke={mango} strokeWidth="4" />
    </>;
    case 'fire': return <>
      <path fill={mango} d="M24 27 5 23 12 17 3 8 16 11 15 2 31 14 40 4 38 19Z" />
      <path fill={jade} d="M8 42 14 34Q4 28 8 20Q19 8 34 17Q38 26 44 24Q50 23 48 35L39 39H22L17 45Z" />
      <path d="m19 20 9 3-7 4m19 3h1" strokeWidth="3" fill="none" />
      <path className="sticker-accent" fill={coral} d="M30 36Q39 34 42 29L42 35 51 31Q50 51 30 36Z" />
      <path fill={mango} stroke="none" d="M34 36 43 36 47 39Z" />
    </>;
    case 'cheers': return <>
      <path className="sticker-accent" stroke={mango} strokeWidth="4" d="M26 4v6m-10-3 4 5m16-5-4 5" />
      {[false, true].map(right => (
        <g key={String(right)} transform={right ? 'translate(52 0) scale(-1 1)' : undefined}>
          <path fill={right ? jade : coral} d="M2 14 25 20 18 42 4 38Z" />
          <path d="M7 31 19 34" stroke={mango} strokeWidth="4" />
          <ellipse transform="rotate(15 14 17)" fill={cream} cx="14" cy="17" rx="12" ry="4" />
        </g>
      ))}
    </>;
    case 'gg': return <>
      <path fill={mango} d="M13 20 9 6 20 11 26 2 32 11 43 6 39 20Z" />
      <path fill={coral} d="M5 28Q11 14 26 16Q42 14 47 28V36Q42 46 26 45Q10 46 5 36Z" />
      <path d="M13 26q3-6 7 0m12 0q4-6 7 0" strokeWidth="3" fill="none" />
      <path fill={cream} d="M12 32Q26 35 40 32Q26 52 12 32Z" />
      <path className="sticker-accent" fill={coral} d="M26 7 30 11 26 15 22 11Z" />
    </>;
    default: return null;
  }
}

export function Sticker({ kind }: { kind?: Kind }) {
  if (!kind || kind === 'laugh' || kind === 'tease' || kind === 'clap') return <Pig kind={kind} />;
  return (
    <svg viewBox="0 0 52 48" width="38" height="36" aria-hidden="true" focusable="false"
      stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      <Illustration kind={kind} />
    </svg>
  );
}
