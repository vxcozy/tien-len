function Lantern({ side }: { side: 'left' | 'right' }) {
  return (
    <svg viewBox="0 0 100 210" className={`lantern ${side}`}>
      <path d="M50 0v195" stroke="#361e30" strokeWidth="4"/>
      <path d="M46 168h8l3 34-7-4-7 4Z" fill="#ec5341"/>
      <circle cx="50" cy="162" r="6" fill="#ffd26a"/>
      <rect x="30" y="49" width="40" height="105" rx="5" fill="#713143" stroke="#ffc75f" strokeWidth="3"/>
      <ellipse cx="50" cy="102" rx="46" ry="45" fill="#f0493a" stroke="#96293c" strokeWidth="3"/>
      <ellipse cx="50" cy="102" rx="34" ry="45" fill="#ff733d" stroke="#cf3039" strokeWidth="2"/>
      <ellipse cx="50" cy="102" rx="18" ry="45" fill="#ffb44e" stroke="#e34835" strokeWidth="2"/>
      <path d="M9 80Q50 66 91 80M9 125Q50 139 91 125" stroke="#ffdb6f" fill="none" strokeWidth="3"/>
    </svg>
  );
}

function Sampan({ side }: { side: 'left' | 'right' }) {
  return (
    <svg className={`sampan ${side}`} viewBox="0 0 140 96">
      <path fill="#071d32" d="M2 43Q72 57 138 40L115 61H26ZM33 48V32Q33 12 60 12H76Q99 12 99 34V48Z"/>
      <path d="M36 46V32Q36 15 56 15H72Q56 18 56 36V48Z" fill="#df5940"/>
      <path d="M20 50Q76 61 126 48M38 31Q41 17 55 17" fill="none" stroke="#ffa55d" strokeWidth="3"/>
      <path d="M110 49V6H96" fill="none" stroke="#071d32" strokeWidth="4"/>
      <ellipse cx="96" cy="16" rx="7" ry="9" fill="#ffdf80" stroke="#ff7545" strokeWidth="3"/>
      <path fill="#ffbd69" d="M68 66h54l-40 4ZM75 75h31l-8 3ZM84 85h19l-15 2Z"/>
      <path fill="#55abaab" d="M5 70h60L31 74ZM26 80h48L59 83ZM104 79h30l-24 3Z"/>
    </svg>
  );
}

export function Harbor({ showBoats = false }: { showBoats?: boolean }) {
  return (
    <div className="harbor" aria-hidden="true">
      <svg viewBox="0 0 1000 500" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[55%] w-full">
        <path fill="#19737c" d="M0 30Q80 0 100 105T184 140Q221 74 239 133T291 213L705 200Q742 202 768 108T830 124Q870 180 891 75T1000 56V285H0Z"/>
        <path fill="#104259" d="M0 60Q71 130 86 199T155 209Q202 155 222 217T310 251H630Q785 245 811 198T879 159Q900 189 916 139T1000 70V280H0Z"/>
        <path fill="#0b2d43" d="M0 193Q107 205 162 251H310Q60 278 0 264ZM1000 157Q946 160 903 207T714 257L1000 286Z"/>
        <path fill="#ffc271" opacity=".65" d="M48 284h121l-67 4zm71 12h98l-58 3zm730-21h82l-43 4zm44 17h94l-63 3zM60 319h33l-19 2z"/>
        <path fill="#4c9e9c" opacity=".55" d="M0 339h186L0 346zm73 45h267L172 390zm634-52h170l-109 5zm115 41h178v7zm-97 51h204l-146 5z"/>
      </svg>
      {showBoats && <><Sampan side="left"/><Sampan side="right"/></>}
      <Lantern side="left"/><Lantern side="right"/>
    </div>
  );
}
