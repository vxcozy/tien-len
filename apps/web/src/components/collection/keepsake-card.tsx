import { useEffect, useRef, type Ref } from 'react';
import { type Keepsake, recap } from '../../lib/keepsakes';
import { MoonlitScene } from '../gift/moonlit-scene';

const suits: Record<string, string> = { s: '♠', c: '♣', h: '♥', d: '♦' };
const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export function playedOn(card: Keepsake) {
  return dateFormat.format(card.playedAt);
}

function label(id: string) {
  return id.slice(0, -1) + suits[id.slice(-1)];
}

function FittedText({ x, y, limit, children }: { x: number; y: number; limit: number; children: string }) {
  const ref = useRef<SVGTextElement>(null);
  // Measure after the parent dialog has opened and the SVG is visible.
  useEffect(() => {
    const text = ref.current!;
    text.removeAttribute('textLength');
    if (text.getComputedTextLength() > limit) text.setAttribute('textLength', String(limit));
  }, [children, limit]);
  return <text ref={ref} x={x} y={y} fontSize="18" unicodeBidi="isolate" lengthAdjust="spacingAndGlyphs">{children}</text>;
}

function WinningPlay({ cards }: { cards: string[] }) {
  if (!cards.length) return <text x="200" y="440" fontSize="18" fontWeight="bold">Instant win</text>;
  const spacing = Math.min(38, 308 / cards.length);
  return (
    <g transform="translate(200 436)">
      {cards.map((id, i) => {
        const offset = i - (cards.length - 1) / 2;
        const red = /[dh]$/.test(id);
        return (
          <g key={id} transform={`translate(${offset * spacing} ${offset ** 2 * .26}) rotate(${offset * 2})`}>
            <rect x="-17" y="-23" width="34" height="48" rx="5" fill="#d89862" />
            <rect x="-17" y="-25" width="34" height="48" rx="5" fill="#fffdfa" stroke="#b87a59" />
            <text fill={red ? '#c12a49' : '#172851'} x={spacing < 34 ? -4 : 0} fontSize="17" fontWeight="bold">
              <tspan y="-5">{id.slice(0, -1)}</tspan>
              <tspan x={spacing < 34 ? -4 : 0} y="15" fontSize="22">{suits[id.slice(-1)]}</tspan>
            </text>
          </g>
        );
      })}
    </g>
  );
}

// Keep the typography and shapes inside the SVG so the downloaded card
// has the same layout without a screenshot, a web font or a network request.
export function KeepsakeCard({ card, ref }: { card: Keepsake; ref?: Ref<SVGSVGElement> }) {
  const { score, title, format } = recap(card);
  const date = playedOn(card);
  const hearts = card.pairedHearts;
  const detail = hearts ? `${hearts} heart ${hearts === 1 ? 'exchange' : 'exchanges'}` : 'Moonlit Harbor';
  const caption = card.caption || 'My favorite seat is next to you.';
  const summary = [title, date, format, `${card.winner} won ${score} against ${card.partner}`,
    card.cards.length ? 'Winning play ' + card.cards.map(label).join(' ') : 'Instant win', detail, caption];

  return (
    <svg ref={ref} className="keepsake-card" viewBox="0 0 400 552" role="img" aria-label={summary.join('. ')}>
      <rect width="400" height="552" fill="#fff0d1" />
      <svg width="400" height="290"><MoonlitScene /></svg>
      <path fill="#fff0d1" d="M0 260Q200 303 400 260V298H0Z"/>
      <path fill="none" stroke="#edb858" strokeWidth="2" d="M0 253Q200 296 400 253"/>
      <rect x="7" y="7" width="386" height="538" rx="15" stroke="#ffce79" strokeWidth="2" fill="none" />
      <g textAnchor="middle" fontFamily="Arial, sans-serif" fill="#361d3c">
        <rect x="88" y="260" width="224" height="32" rx="16" fill="#88274a" stroke="#ffcf72" strokeWidth="2"/>
        <text x="200" y="281" fontWeight="bold" fontSize="12" letterSpacing="1.4" fill="#fff2b8">TIẾN LÊN · {format.toUpperCase()}</text>
        <text x="200" y="325" fontSize="29" fontFamily="Georgia, serif" fontWeight="bold">{title}</text>
        <text x="200" y="347" fontSize="14" fill="#7c4052">{date} · {detail}</text>
        <path d="M29 365H371M29 479H371" stroke="#bf8267" strokeDasharray="3 4"/>
        <g fontWeight="bold">
          {[card.winner, card.partner].map((name, i) => (
            <FittedText key={i} x={i ? 309 : 91} y={394} limit={128}>{name}</FittedText>
          ))}
          <text x="200" y="395" fontSize="24" fill="#a42a49">{score}</text>
        </g>
        <WinningPlay cards={card.cards} />
        <g fontStyle="italic" fontFamily="Georgia, serif">
          <FittedText x={200} y={507} limit={338}>{caption}</FittedText>
        </g>
        <path fill="#c43451" d="M200 535Q181 522 192 518Q197 516 200 522Q205 514 211 519Q218 525 200 535Z"/>
        <path stroke="#c88968" d="M120 526H179M221 526H280"/>
      </g>
    </svg>
  );
}
