import type { CSSProperties } from 'react';

// Sample a heart outline. Each spark flies out from the same point, then falls.
const sparks = Array.from({ length: 32 }, (_, i) => {
  const t = i * Math.PI / 16;
  const x = 16 * Math.sin(t) ** 3;
  const y = -13 * Math.cos(t) + 5 * Math.cos(2*t) + 2 * Math.cos(3*t) + Math.cos(4*t);
  return {
    '--flight-x': (x * 3.2).toFixed(1) + 'px',
    '--flight-y': (y * 3.2).toFixed(1) + 'px',
    '--spark-life': (970 + (i * 67) % 260) + 'ms',
  } as CSSProperties;
});

export function Fireworks() {
  return (
    <span className="love-fireworks" aria-hidden="true">
      {['rose', 'honey'].map(color => (
        <span className={color} key={color}>
          {sparks.map((style, i) => <i key={i} style={style} />)}
        </span>
      ))}
    </span>
  );
}
