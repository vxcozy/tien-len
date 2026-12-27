import { useId } from 'react';

const bands = {
  sky: ['#0e103c', '#293376', '#5960a2', '#e17d93', '#ffba81'],
  river: ['#58b5b8', '#19758a', '#10446a', '#13204b', '#0c1138'],
  peach: ['#fffefd', '#ffe6bd', '#ffac73'],
  ear: ['#ffdfba', '#ff9d9b', '#dc5470'],
  nose: ['#ffb8a4', '#ff7f91', '#f66181'],
  straw: ['#fff4a6', '#ffc054', '#ce6231'],
  hull: ['#d76a32', '#97352b', '#552036', '#271532'],
  brass: ['#fff0a4', '#ffbd58', '#e57632'],
  heart: ['#ff9694', '#ff4a65', '#d51950'],
};

const lights = {
  aura: ['#fff4a6', '#ffbf60', '#ff803f'],
  moon: ['#ffffed', '#fff8c3', '#ffdf87'],
  silk: ['#fffbb0', '#ffb637', '#fa4b27', '#b6153d'],
  skin: ['#fff1dd', '#ffd3bd', '#ffa4a7', '#e76a87'],
  blush: ['#fc496d', '#ff6384'],
  reflection: ['#ffe692', '#ff9851'],
};

function Pigments({ prefix }: { prefix: string }) {
  return (
    <defs>
      {Object.entries(bands).map(([name, colors]) => (
        <linearGradient key={name} id={prefix + name} x2="0" y2="1">
          {colors.map((color, i) => (
            <stop key={color} offset={i / (colors.length - 1)} stopColor={color} />
          ))}
        </linearGradient>
      ))}
      {Object.entries(lights).map(([name, colors]) => (
        <radialGradient key={name} id={prefix + name}
          cy={name === 'skin' ? '.38' : '.5'} r={name === 'skin' ? '.64' : '.5'}>
          {colors.map((color, i) => (
            <stop key={color} offset={i / (colors.length - 1)} stopColor={color}
              stopOpacity={['aura', 'blush', 'reflection'].includes(name) && i === colors.length - 1 ? 0 : 1} />
          ))}
        </radialGradient>
      ))}
    </defs>
  );
}

type Palette = { paint: (name: keyof typeof bands | keyof typeof lights) => string };

function Sky({ paint }: Palette) {
  return (
    <g>
      <path fill={paint('sky')} d="M0 0H400V165H0Z" />
      <ellipse cx="200" cy="95" rx="182" ry="164" fill={paint('aura')} opacity=".8" />
      <g fill="#ffefb6">
        <circle cx="200" cy="91" r="87" opacity=".12" />
        <circle cx="200" cy="91" r="81" opacity=".25" />
        <circle data-motif="full-moon" cx="200" cy="91" r="77" fill={paint('moon')} stroke="#fffdcd" strokeWidth="2" />
        <path fill="#fffdf2" opacity=".65" d="M130 88Q140 25 201 19Q141 32 130 88" />
        <path fill="#ffc578" opacity=".26" d="M217 22Q272 43 268 96Q257 139 220 155Q268 145 276 94Q275 38 217 22" />
      </g>
      <g fill="#fff1bf">
        <path d="M9 43h2v2H9zm24 24h2v2h-2zm30-58h2v2h-2zm18 45h2v2h-2zm20-35h2v2h-2zm11 69h2v2h-2zm19-73h2v2h-2zm154-2h2v2h-2zm6 52h2v2h-2zm34-27h2v2h-2zm24-27h2v2h-2zm31 30h2v2h-2zm8 27h2v2h-2z" />
        {[[34,23,1],[72,72,.65],[103,39,1.2],[138,32,.5],[268,21,.6],[303,42,1],[361,58,1.3],[380,16,.6]].map(([x,y,s]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            <path d="M0-7Q.8-.7 5 0Q.8.7 0 7Q-.8.7-5 0Q-.8-.7 0-7" />
            <circle r="9" fill={paint('aura')} opacity=".45" />
          </g>
        ))}
      </g>
      <g fill={paint('peach')} opacity=".52">
        <path d="M-8 88Q19 83 45 84Q56 72 76 78Q94 58 119 73Q125 76 147 76Q134 79 107 79Q92 88 54 87Z" />
        <path d="M220 97Q234 93 252 94Q272 80 288 88Q307 68 333 81L336 84Q369 83 379 90Q330 88 304 94Q260 99 220 97" />
        <path d="M278 60Q294 56 314 57Q322 51 333 56L351 58ZM48 99Q83 92 121 98Z" />
      </g>
      <path fill="#66508a" d="M0 95Q22 97 52 121L80 109L119 129L164 122L238 138L297 105L314 115Q341 109 357 92Q373 78 400 88V162H0Z" />
      <path fill="#314375" d="M0 117Q30 105 51 116L77 132L99 127L156 148H261L316 125Q359 133 400 97V162H0Z" />
    </g>
  );
}

function Harbor({ paint }: Palette) {
  return (
    <g data-motif="harbor">
      {[[3,121,1.1],[39,135,.91],[70,141,.7],[326,137,.91],[356,124,1],[390,133,.95]].map(([x,y,s]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M-16 0H16V36H-16Z" fill="#242451" />
          <path d="M-21-8Q-12-5-7-13H8Q12-5 21-8Q16 0 0 0T-21-8" fill="#191941" stroke="#e7885a" strokeWidth=".8" />
          <path d="M-22 6Q-14 9-11 3H11Q14 9 22 6Q19 11 0 12T-22 6" fill="#141637" />
          <path d="M-11 1h5v4h-5zm8 0h6v4h-6zm9 0h5v4H6zm-19 14h4v8h-4zm7 0h4v8h-4zm5 0h4v8h-4zm9 0h5v8H8z" fill="#ffbe60" />
          <path d="M-16 24H16M-11 14V25M10 14V25" stroke="#502344" />
          <circle cy="10" r="20" fill={paint('aura')} opacity=".26" />
        </g>
      ))}
      <path d="M0 153H400V164H0Z" fill="#181b43" />
      {[0, 1].map(side => (
        <g key={side} transform={side ? 'translate(400 3) scale(-1 1)' : undefined}>
          <path d="M-2 102Q31 138 85 120" fill="none" stroke="#361e41" />
          {[[6,110],[19,119],[33,125],[48,128],[64,128]].map(([x,y]) => (
            <g key={x}>
              <circle cx={x} cy={y} r="11" fill={paint('aura')} />
              <ellipse cx={x} cy={y} rx="2.8" ry="4" fill={paint('silk')} />
            </g>
          ))}
        </g>
      ))}
    </g>
  );
}

function River({ paint }: Palette) {
  return (
    <g data-motif="river">
      <path d="M0 158H400V290H0Z" fill={paint('river')} />
      <ellipse cx="200" cy="171" rx="160" ry="106" fill={paint('reflection')} />
      <path fill="#072d55" opacity=".6" d="M0 171L73 169L36 174L90 177L16 178L51 181H0ZM400 166L338 170L363 172L294 180L390 178L358 182L400 184Z" />
      <path fill="#71f0d7" opacity=".54" d="M0 196l28-2 26 2-40 2zM26 201h19l-5 1H21zm305 2 69-5v3zm31 4 21-2 17 1-18 2zM0 222l44-3 46 2-83 2zm40 4h29l-18 2zm261-4 58-4 24 2-48 3zM6 259l39-3 33 2-29 2zM291 269l40-5 54 2-37 1zM50 277l64-3 19 2-41 2z" />
      <ellipse cx="200" cy="242" rx="132" ry="12" fill="#100f30" opacity=".74" />
      <g data-motif="reflections">
        {[[18,159,.51],[44,159,.38],[96,211,1.12],[302,215,.97],[346,159,.43],[376,159,.58]].map(([x,y,s]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            <ellipse cy="25" rx="24" ry="42" fill={paint('reflection')} opacity=".6" />
            <path fill="#ff8952" d="M-8 3L8 0L6 4L16 6L-18 8ZM-15 18L19 17L9 21L-8 20ZM-21 32L5 29L18 32L-3 34ZM-13 42L10 40L22 42L6 44Z" />
            <path fill="#fff695" d="M-13 2H12L-1 4ZM-20 12L9 10L17 12L1 14ZM-6 18H9L1 20ZM-13 25L3 23L22 25L5 26ZM-16 37L2 35L12 36L-4 38ZM-9 49L16 48L-1 50Z" />
          </g>
        ))}
        <path fill="#ffbd69" d="M116 251Q190 247 287 251L200 253ZM140 262L206 258L238 261L191 263ZM210 270L255 267L279 269L233 271ZM113 284L164 280L216 282L159 284Z" />
        <path fill="#fff2aa" d="M89 247Q155 244 223 248L143 249ZM201 256L252 254L266 256L234 257ZM125 266L167 264L192 266L148 268ZM154 274L206 272L234 274L191 276ZM211 287L248 285L270 286L232 288Z" />
      </g>
    </g>
  );
}

function FlowerCrown() {
  return (
    <g data-motif="flower-crown">
      <path d="M-29-20Q-46-21-45-34Q-33-35-29-20M-21-29Q-32-39-24-44Q-14-40-21-29M-9-35Q-13-48-3-46L0-35M10-31Q17-45 25-40Q24-31 10-31M20-27Q35-37 38-29Q32-20 20-27" fill="#287669" stroke="#ffd591" />
      {[[-32,-23,.78],[-20,-32,1],[-5,-36,.85],[10,-34,1.05],[24,-28,.68]].map(([x,y,s], i) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s}) rotate(${i * 32})`}>
          <path fill={i % 2 ? '#ff5364' : '#fff4d3'} stroke={i % 2 ? '#aa244e' : '#f49c55'}
            d="M-4-5C-6-14 6-14 4-5C12-10 16 2 6 2C14 9 1 15 0 6C-3 15-14 8-6 2C-16 2-11-10-4-5Z" />
          <circle r="4" fill="#f49428" />
          <circle cy="-1" r="3" fill="#ffea70" />
          <circle cx="-1" cy="-2" r="1.2" fill="white" />
        </g>
      ))}
    </g>
  );
}

function StrawHat({ paint }: Palette) {
  return (
    <g data-motif="straw-hat" transform="translate(5 -26) rotate(12)">
      <ellipse rx="50" ry="9" fill="#703439" stroke="#ffd674" strokeWidth="2" />
      <path d="M-50 0Q-38-10-4-33Q0-36 4-33Q34-14 50 0Q7 10-50 0Z"
        fill={paint('straw')} stroke="#9e462f" strokeWidth="1.5" />
      <path d="M-37-9Q-8 0 37-9M-28-16Q-1-10 27-16M-18-23Q0-21 17-23M0-33L-26 2M0-33L-8 4M0-33L12 4M0-33L31 2" fill="none" stroke="#a94421" opacity=".45" />
      <path d="M-48-1Q-6 8 48 0M-39-8L-4-32" fill="none" stroke="#ffe996" strokeWidth="2.4" />
      <path d="M-12-27Q0-29 13-27L4-34Q0-37-4-34Z" fill="#ae3741" />
    </g>
  );
}

function Pig({ paint, flowers }: Palette & { flowers: boolean }) {
  const tilt = flowers ? 'translate(160 158) rotate(7)' : 'translate(240 155) rotate(-6)';
  return (
    <g data-motif="pig" transform={tilt}>
      <ellipse cy="45" rx="34" ry="27" fill={paint('skin')} stroke="#9b3957" strokeWidth="2" />
      <path d="M-32 38Q0 60 32 38L31 28Q0 39-31 28Z" fill={flowers ? '#c62755' : '#126968'} />
      <g className={flowers ? 'moonlit-lean-left' : 'moonlit-lean-right'}>
        <path d="M-35-10C-47-13-52-39-44-39Q-27-40-17-24M36-10C49-19 47-40 42-39Q28-38 17-23"
          fill={paint('ear')} stroke="#a23b55" strokeWidth="2" />
        <path d="M-35-13Q-45-20-42-33Q-29-31-24-19M36-12Q44-23 40-33Q28-29 25-19" fill="#e95f79" />
        <path d="M-42 4C-42-19-26-35 0-35S42-18 42 4C45 25 22 37 0 37S-45 26-42 4Z"
          fill={paint('skin')} stroke="#93324f" strokeWidth="2.2" />
        <path d="M-39 3Q-38-28-7-32M39 6Q40-15 21-26" stroke="#ffebbd" strokeWidth="2.4" fill="none" />
        {flowers ? <FlowerCrown /> : <StrawHat paint={paint} />}
        <g transform={flowers ? 'translate(4 1)' : 'translate(-4 2)'}>
          {[-1,1].map(side => (
            <g key={side} transform={`translate(${side * 18} 0)`}>
              <ellipse cx={side * 7} cy="10" rx="12" ry="8" fill={paint('blush')} opacity=".86" />
              <path transform={`translate(${side * 7} 10)`} d="M-4 1L-2-2M1 1L3-2" stroke="#ffb7ad" strokeWidth="1.6" />
              <g className="moonlit-eye">
                {flowers && <path d={side < 0 ? 'M-3-2Q-7-2-8-6' : 'M3-2Q7-2 8-6'} fill="none" stroke="#4c172b" strokeWidth="2" />}
                <ellipse rx={flowers ? 5 : 4.6} ry={flowers ? 6.9 : 6.2} fill="#351329" />
                <ellipse cy="3" rx="3.2" ry="2.3" fill="#813444" />
                <circle cx="-1.3" cy="-2.4" r="2.1" fill="#fffdf3" />
                <circle cx="1.3" cy="2.5" r=".95" fill="#ffdcc1" />
              </g>
              <path className="moonlit-lid" opacity="0" d="M-5 1Q0-5 5 1" fill="none" stroke="#431527" strokeWidth="2.8" />
              {!flowers && <path d="M-4-11Q0-14 4-12" fill="none" stroke="#bb5260" strokeWidth="2" />}
            </g>
          ))}
          {flowers ? (
            <path d="M-6 21Q0 28 6 21" fill="none" stroke="#701d38" strokeWidth="2.4" />
          ) : (
            <g>
              <path d="M-8 19Q0 21 8 19C6 31-6 31-8 19" fill="#681b34" />
              <path d="M-5 25Q0 21 5 25Q0 31-5 25" fill="#ff6b81" />
            </g>
          )}
          <ellipse cy="11" rx="14" ry="9" fill="#c24562" opacity=".35" />
          <ellipse cy="9" rx="13.2" ry="9" fill={paint('nose')} stroke="#dc5570" strokeWidth="1.4" />
          <path d="M-10 5Q-4-1 6 3" fill="none" stroke="#ffd4b9" strokeWidth="2" />
          <ellipse cx="-5" cy="9" rx="2.5" ry="3.9" fill="#8b2949" />
          <ellipse cx="5" cy="9" rx="2.5" ry="3.9" fill="#8b2949" />
        </g>
      </g>
    </g>
  );
}

function Lantern({ paint }: Palette) {
  return (
    <g data-motif="lantern">
      <path d="M-22 63Q-31 22-22-22Q-20-34 4-31" fill="none" stroke="#441e31" strokeWidth="5" />
      <path d="M-24 63Q-32 21-23-22Q-21-35 4-32" fill="none" stroke="#efae58" strokeWidth="1.6" />
      <circle r="43" fill={paint('aura')} opacity=".72" />
      <path d="M0-31V-16M0 15V32" stroke="#7b3536" strokeWidth="2" />
      <path d="M-1 23L-4 33L3 34L1 23Z" fill="#fa4c36" />
      <circle cy="22" r="2.4" fill="#ffda64" />
      <path d="M-6-19H6V19H-6Z" fill={paint('brass')} stroke="#8f382b" />
      <ellipse rx="14" ry="17" fill={paint('silk')} stroke="#ffd579" strokeWidth="1.2" />
      <path d="M-4-16Q-14 0-4 16M4-16Q14 0 4 16M0-16V16" fill="none" stroke="#fff8a9" opacity=".76" />
      <path d="M-5-17H5M-5 17H5" stroke="#ffec84" strokeWidth="2" />
    </g>
  );
}

function Boat({ paint }: Palette) {
  return (
    <g className="moonlit-boat" data-motif="lantern-boat">
      <path d="M57 184Q200 172 343 184L304 219H95Z" fill="#411632" stroke="#f8a551" strokeWidth="3" />
      <g transform="translate(94 137)"><Lantern paint={paint} /></g>
      <g transform="translate(306 147) scale(-.89 .89)"><Lantern paint={paint} /></g>
      <Pig flowers paint={paint} />
      <Pig flowers={false} paint={paint} />
      <path d="M48 174Q185 245 352 174Q331 227 281 241Q201 249 120 241Q71 228 48 174"
        fill={paint('hull')} stroke="#36182f" strokeWidth="3" />
      <path d="M68 195Q187 250 333 195M84 215Q192 251 317 215" fill="none" stroke="#41162d" strokeWidth="2" />
      <path d="M72 200Q185 251 328 200M94 222Q195 251 307 222" fill="none" stroke="#f29146" opacity=".65" />
      <path d="M45 171Q182 239 355 171L349 182Q190 250 51 181Z" fill={paint('brass')} stroke="#8b3224" strokeWidth="1.8" />
      <path d="M46 171Q182 239 354 171" stroke="#ffe799" strokeWidth="2" fill="none" />
      {[0,1].map(side => (
        <g key={side} transform={side ? 'translate(400 0) scale(-1 1)' : undefined}>
          <path d="M50 177Q28 160 48 156C63 153 59 173 49 165Q63 186 92 195" fill={paint('hull')} stroke="#feba57" strokeWidth="2" />
          <path d="M91 208Q106 220 126 218Q108 217 91 208M111 223Q136 234 161 232Q140 230 111 223" fill="#ffc363" />
          <circle cx="73" cy="198" r="3.3" fill="#f89434" />
          <circle cx="73" cy="197" r="1.7" fill="#fff4a4" />
          {[137,178].map(x => (
            <g key={x} transform={`translate(${x} ${x === 137 ? 205 : 211}) rotate(8)`}>
              <path d="M-10-1C-10-17 12-17 11-1C12 11 3 11 0 7C-4 11-12 9-10-1Z" fill={paint('skin')} stroke="#a23954" strokeWidth="1.8" />
              <path d="M0 7V3" stroke="#ad3557" strokeWidth="1.6" />
            </g>
          ))}
        </g>
      ))}
      <g transform="translate(200 229)" fill={paint('brass')} stroke="#762131">
        <path d="M0 8Q-21 10-23-5Q-7-5 0 8Q7-5 23-5Q21 10 0 8" />
        <path d="M0 9Q-14 3 0-12Q14 3 0 9" />
        <path d="M-30 0L-35-3L-40 0L-35 3ZM30 0L35-3L40 0L35 3Z" />
      </g>
      <g transform="translate(200 78)">
        <g data-motif="heart" className="moonlit-heart">
          <path d="M0 13C-5 8-17 1-14-7Q-9-17 0-8Q9-17 14-7C17 1 5 8 0 13" fill={paint('heart')} stroke="#b73243" strokeWidth="1.4" />
          <path d="M-11-4Q-10-9-6-8" fill="none" stroke="#fff8d6" strokeWidth="2.4" />
          <path d="M-19-1L-24-4M19-1L24-4M-15-14L-18-18M15-14L18-18" stroke="#f69940" strokeWidth="2.4" />
        </g>
      </g>
    </g>
  );
}

export function MoonlitScene() {
  const prefix = `moonlit-${useId()}-`;
  const paint: Palette['paint'] = name => `url(#${prefix}${name})`;

  return (
    <svg className="moonlit-scene" viewBox="0 0 400 290" width="100%" role="img" focusable="false"
      aria-labelledby={prefix + 'title'} aria-describedby={prefix + 'description'}
      strokeLinecap="round" strokeLinejoin="round">
      <title id={prefix + 'title'}>Two little pigs under a full moon</title>
      <desc id={prefix + 'description'}>
        Two pink pigs nestle together in a wooden boat, one in a flower crown and one in a straw hat.
        A heart floats above them. Gold lantern light ripples across a Vietnamese harbor.
      </desc>
      <Pigments prefix={prefix} />
      <Sky paint={paint} />
      <Harbor paint={paint} />
      <River paint={paint} />
      <Boat paint={paint} />
    </svg>
  );
}
