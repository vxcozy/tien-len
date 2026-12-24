interface AvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const palettes = [
  ['#834479', '#ffd26c'], ['#137573', '#ffbca9'], ['#8453ad', '#ffe4ac'],
  ['#246ba2', '#ffb69f'], ['#b84660', '#fff3ce'], ['#905129', '#9be2d6'],
];

export function Avatar({ name, size = 'md', className = '' }: AvatarProps) {
  const px = { sm: 44, md: 56, lg: 76 }[size];
  const seed = Array.from(name).reduce((n, letter) => (n * 31 + letter.charCodeAt(0)) >>> 0, 0);
  const [background, fur] = palettes[seed % palettes.length];
  const pig = (seed & 4) !== 0;
  const wink = (seed & 8) !== 0;

  return (
    <svg aria-hidden="true" width={px} height={px} viewBox="0 0 48 48"
      className={`shrink-0 rounded-full border-2 border-white/80 shadow-md ${className}`}>
      <circle cx="24" cy="24" r="24" fill={background} />
      <g stroke="#46243a" strokeWidth="1.8" strokeLinejoin="round">
        <path fill={fur} d="M6 25L7 6L20 14H28L41 6L42 25Z"/>
        <path fill="#ff8981" stroke="none" d="M10 20V12L17 17M38 20V12L31 17"/>
        <ellipse cx="24" cy="30" rx="20" ry="17" fill={fur} />
        <g fill="#311d31" strokeLinecap="round">
          <ellipse cx="15" cy="26" rx="1.5" ry="2.2"/>
          {wink ? <path d="M30 26q3-4 6 0" fill="none"/> : <ellipse cx="33" cy="26" rx="1.5" ry="2.2"/>}
        </g>
        <path d="M8 31h6m20 0h6" stroke="#fa6f72" strokeWidth="3" strokeLinecap="round"/>
        {pig ? (
          <>
            <ellipse cx="24" cy="33" rx="8" ry="5.5" fill="#ff9397"/>
            <path d="M21 31v4m6-4v4"/>
          </>
        ) : (
          <>
            <path d="M21 30h6l-3 3Z" fill="#46243a"/>
            <path d="M18 34q3 4 6 0q3 4 6 0" fill="none"/>
          </>
        )}
      </g>
    </svg>
  );
}
