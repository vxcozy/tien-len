import type { ReactElement, ReactNode } from 'react';
import type { ThemeId } from '../../lib/collection';

// Stretch only the distant scenery. Keep foreground cutouts in proportion
// on both the tall play surface and the 2:1 collection swatches.
function Landscape({ children }: { children: ReactNode }) {
  return (
    <svg className="scene-horizon" viewBox="0 0 800 400" preserveAspectRatio="none" focusable="false">
      {children}
    </svg>
  );
}

function SilkLantern() {
  return (
    <g>
      <path d="M-4 59h8l2 24-6-4-6 4z" fill="#ed5540" />
      <path d="M-10 0h20v57h-20z" fill="#512131" stroke="#f9bc56" strokeWidth="2" />
      <path d="M-11 5C-38 11-36 46-10 52H10C36 46 38 11 11 5Z" fill="#c42b35" />
      <ellipse cy="28" rx="22" ry="24" fill="#ff6330" />
      <ellipse cy="28" rx="11" ry="24" fill="#ffaf40" />
      <path d="M-26 16Q0 8 26 16M-26 40Q0 48 26 40" stroke="#ffdb73" strokeWidth="3" fill="none" />
      <circle cy="61" r="4" fill="#ffdf7a" />
    </g>
  );
}

function Harbor() {
  return (
    <>
      <Landscape>
        <path fill="#417d89" d="M0 100Q56 82 82 155T143 150C164 39 215 57 237 151S334 145 367 190Q463 244 511 164T586 161Q639 224 662 115T764 124L800 89V254H0Z" />
        <path fill="#175366" d="M0 116Q43 87 67 179T121 190Q168 132 208 202L325 230H521Q560 198 615 192T730 144Q768 110 800 151V248H0Z" />
        <path fill="#0b3449" d="M0 162Q42 166 57 197T163 223L265 236L0 249ZM800 168L762 200Q720 194 689 219L550 237L800 247Z" />
        <path fill="#ffc475" d="M552 243H771L621 251ZM584 257H707L674 263ZM620 278H745L644 283ZM19 251H102L55 255Z" />
        <path fill="#45a3a7" d="M0 273H193L65 279ZM70 300H312L173 305ZM427 316H673L575 322ZM604 350H800V357ZM0 367H140L0 375Z" />
      </Landscape>
      <svg className="scene-nw" viewBox="0 0 240 190" focusable="false">
        <path d="M-8 67Q113 71 235-10M45 63V82M135 40V54" stroke="#432439" strokeWidth="4" fill="none" />
        <g transform="translate(45 78) scale(1.2)"><SilkLantern /></g>
        <g transform="translate(135 51) scale(.73)"><SilkLantern /></g>
      </svg>
      <svg className="scene-se" viewBox="0 0 240 190" focusable="false">
        <path fill="#ffc36a" d="M10 153H231L120 159ZM86 166H214L166 172ZM107 181H170L146 184Z" />
        <g className="junk-hull">
          <path d="M120 14V136M173 48V126" stroke="#291e32" strokeWidth="5" />
          <path fill="#ffb44f" d="M119 19L75 8L85 21L73 25ZM173 48L148 41V53Z" />
          <path fill="#ef5634" d="M115 26Q49 45 31 115L115 101ZM169 59Q149 68 132 104L169 99Z" />
          <path fill="#ff9445" d="M115 28Q74 54 64 109L115 101Z" />
          <path d="M71 49L115 38M49 75L115 60M37 97L115 81M146 80L169 75M137 93L169 88" fill="none" stroke="#84253a" strokeWidth="3" />
          <path fill="#442039" d="M13 112Q125 139 234 99L206 144H56ZM147 106H202L214 124H141Z" />
          <path d="M29 121Q135 144 221 111M155 113H195" fill="none" stroke="#ffbe60" strokeWidth="5" />
        </g>
      </svg>
    </>
  );
}

function Blossom({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {[0, 72, 144, 216, 288].map(angle => (
        <path key={angle} transform={`rotate(${angle})`} fill="currentColor"
          d="M0 2Q-17-9-5-21L0-17L5-21Q17-9 0 2" />
      ))}
      <circle r="6" fill="#ed6891" />
      <circle r="3" fill="#ffe399" />
    </g>
  );
}

function CherryBlossom() {
  return (
    <>
      <Landscape>
        <path fill="#b3799f" d="M0 148Q73 86 159 138T326 164Q411 100 516 169T683 152Q731 107 800 119V241H0Z" />
        <path fill="#774e80" d="M0 186Q99 139 228 197T450 204Q571 138 641 187T800 167V240H0Z" />
        <path fill="#502f58" d="M549 215V151H522Q568 137 585 112Q599 137 648 151H621V215ZM541 129Q576 111 585 88Q593 111 629 129ZM557 99L581 76L585 44L589 76L613 99Z" />
        <path fill="#ffca94" d="M558 158H570V183H558ZM580 158H590V183H580ZM600 158H612V183H600Z" />
        <path fill="#422b51" d="M0 211Q16 167 65 195Q85 176 125 200L266 231L0 252ZM800 174Q738 142 709 186Q628 163 613 197Q564 165 515 207L414 234L800 251Z" />
        <path fill="none" stroke="#a63c55" strokeWidth="14" d="M-15 253Q156 88 335 241" />
        <path fill="none" stroke="#ffc183" strokeWidth="5" d="M-15 224Q156 59 335 212M37 169V210M97 140V179M163 126V166M224 135V175M287 159V199" />
        <path fill="#eb92ad" d="M0 261H209L36 268ZM114 292H288L156 299ZM508 256H707L579 267ZM547 278H646L598 283ZM680 314H800V320Z" />
      </Landscape>
      <svg className="scene-ne" viewBox="0 0 240 190" focusable="false">
        <path fill="#45203f" d="M245 3L195 20L136 63L51 78L137 72L90 130L64 167L100 130L155 74L193 64L214 102L236 119L215 90L207 58L245 41Z" />
        <g color="#f687aa">
          <Blossom x={202} y={43} scale={1.6} /><Blossom x={125} y={87} />
          <Blossom x={235} y={94} /><Blossom x={67} y={69} scale={.72} />
        </g>
        <g color="#ffe0e8">
          <Blossom x={157} y={61} scale={1.25} /><Blossom x={197} y={80} />
          <Blossom x={97} y={62} /><Blossom x={112} y={120} scale={.8} />
          <Blossom x={231} y={25} scale={1.3} />
        </g>
        <path className="cherry-petal" fill="#ffc8de" d="M190 117Q170 116 177 132Q189 132 190 117" />
        <path className="cherry-petal late" fill="#ffe8ee" d="M50 88Q47 101 60 100Q65 87 50 88" />
      </svg>
      <svg className="scene-sw" viewBox="0 0 240 190" focusable="false">
        <path fill="#663563" d="M-3 72Q33 25 63 45Q90 16 131 48Q92 52 94 78L11 90ZM0 135L47 173H0Z" />
        <path fill="#bf7494" d="M-3 69Q36 16 76 50L33 47L17 67ZM60 43Q81 18 129 46L90 39Z" />
        <path fill="#f8c0cb" d="M38 101Q130 69 202 102Q134 78 38 101M74 143Q161 165 227 127Q175 169 74 143" />
        <path fill="#fff0d5" d="M90 128C43 92 155 79 176 124L207 111L191 131L201 149L176 128Q146 110 90 128" />
        <path fill="#fd624e" d="M91 106Q101 97 115 99L121 117L99 123ZM143 101Q169 109 176 124L156 120Z" />
        <circle cx="84" cy="114" r="3" fill="#34233f" />
        <g color="#ffb6ce"><Blossom x={42} y={79} /><Blossom x={69} y={65} scale={.64} /></g>
      </svg>
    </>
  );
}

function BambooGarden() {
  return (
    <>
      <Landscape>
        <path fill="#61957a" d="M0 128Q66 110 98 157Q164 9 222 108T338 172Q414 45 470 157Q542 217 602 144T727 123L800 69V236H0Z" />
        <path fill="#316554" d="M0 110Q125 147 158 200Q219 128 335 217L501 221Q527 173 573 182T667 158L800 107V249H0Z" />
        <path fill="#163e40" d="M0 99L107 128L124 174L168 183L191 230L0 268ZM800 64L726 74L695 135L598 155L573 202L506 238L800 256Z" />
        <path fill="#80c8ac" d="M40 123H96L111 194L97 194L129 251H23L58 193Z" />
        <path fill="#ccf3ca" d="M50 123H72L78 193L68 189L66 243L86 192L117 244Q137 222 156 246L92 253L13 247Q27 221 43 240L61 192Z" />
        <path fill="#447b53" d="M0 110Q49 75 109 118L103 135L41 127L0 143ZM688 122Q705 67 800 78V138L764 117L729 129Z" />
        <path fill="#86d2ad" d="M13 259Q83 281 215 246Q122 285 13 259M0 287L171 291L0 295ZM584 264L800 257V267ZM382 315H790L532 322Z" />
      </Landscape>
      <svg className="scene-ne" viewBox="0 0 240 190" focusable="false">
        <g transform="rotate(9 190 100)">
          <path fill="#153e31" d="M175-22H209L204 28L210 91L206 170L175 187L178 95L173 23ZM121-8H140L134 55L139 112L116 108L118 51Z" />
          <path fill="#80ac41" d="M180-11H189L186 23L193 87H181L178 25ZM182 99H193L188 162L181 176ZM123 0H128L125 48L128 96H122Z" />
          <path d="M171 25L208 20M175 94L211 89M115 53L138 56" stroke="#ccdb72" strokeWidth="5" />
        </g>
        <g className="bamboo-spray">
          <path fill="none" stroke="#123831" strokeWidth="5" d="M239 24Q162 40 64 110M161 54Q82 23 33 42M164 52L144 139" />
          <path fill="#246042" d="M144 48Q91 75 31 38Q86 30 144 48M115 75Q79 130 6 128Q53 83 115 75M155 49Q88 31 82 5Q132 11 155 49M150 85Q119 100 110 176Q149 148 150 85M162 55Q207 86 186 148Q160 125 162 55" />
          <path fill="#97bf4c" d="M119 76Q99 136 44 165Q55 111 119 76M135 45Q72 37 43 11Q92 4 135 45M161 47Q185 73 167 119Q142 88 161 47" />
        </g>
      </svg>
      <svg className="scene-sw" viewBox="0 0 240 190" focusable="false">
        <path fill="#123f43" d="M0 98Q48 91 63 126Q124 117 154 154L120 190H0Z" />
        <path fill="#439859" d="M7 122C8 92 141 92 155 115L99 126L159 131C129 162 1 154 7 122ZM159 86C167 73 229 78 230 89L199 89L221 97C200 110 141 100 159 86Z" />
        <path fill="#9ccc59" d="M8 118Q52 84 142 109Q29 102 8 118M159 86Q181 66 229 88Q189 78 159 86" />
        <path fill="#e66586" d="M84 122Q49 126 24 83L58 90L51 57L86 81L119 57L115 90L149 80Q131 124 84 122" />
        <path fill="#ffbcc5" d="M84 119Q51 73 85 30Q118 78 84 119M84 119Q50 109 47 78Q82 89 84 119M88 119Q92 87 128 77Q118 115 88 119" />
        <path fill="#ffe4c2" d="M85 118Q69 94 85 72Q102 94 85 118" />
      </svg>
    </>
  );
}

function MidnightMarket() {
  return (
    <>
      <Landscape>
        <path fill="#473d81" d="M0 178L53 122L109 164L153 141L166 120L218 156L261 119L296 154L330 143L404 188L544 121L600 163L668 89L741 134L800 94V269H0Z" />
        <path fill="#231f52" d="M0 90L101 162L78 167V255L0 275ZM96 261V202L70 199Q127 184 156 142Q181 185 226 188L206 199V253ZM800 98L659 160L682 174V264L800 282ZM677 256V198L692 193L594 142L507 192L531 197V251Z" />
        <path fill="#ff9970" d="M5 172H54V214H5ZM112 215H138V240H112ZM160 214H190V240H160ZM555 200H579V231H555ZM592 200H617V231H592ZM717 161H772V223H717Z" />
        <path fill="#b94367" d="M0 200L93 226L69 237L0 220ZM523 210H675L692 234H503ZM686 196L800 162V207L681 228Z" />
        <path fill="#ffc96d" d="M0 219L94 237L72 243L0 229ZM505 234H692L682 242H512ZM683 224L800 197V206L696 231Z" />
        <path fill="#151634" d="M0 237L213 252L360 234L198 276L0 306ZM800 222L687 247L478 240L800 301Z" />
        <path fill="#ad578a" d="M0 315L158 285L91 306ZM143 318L273 278L244 295ZM543 278L723 311L695 317ZM0 369L142 338L42 371Z" />
        <path fill="#ffb15f" d="M15 319L89 306L54 319ZM648 290L752 307L701 304ZM240 275L276 268L265 274Z" />
      </Landscape>
      <svg className="scene-nw" viewBox="0 0 240 190" focusable="false">
        <path fill="#ffebaa" d="M110 24A44 44 0 1 0 156 84A39 39 0 0 1 110 24" />
        <path fill="#fff0bf" d="M44 17L47 28L56 31L47 34L44 45L41 34L32 31L41 28ZM181 52L184 61L192 64L184 66L181 76L178 66L170 64L178 61Z" />
        <path fill="none" stroke="#241837" strokeWidth="5" d="M-9 39Q93 192 249 79" />
        <g className="market-lights">
          <path fill="#fb5e73" d="M32 86L56 115L33 152L10 115ZM168 123L182 141L168 166L154 141Z" />
          <path fill="#ffc85d" d="M98 118L118 143L98 179L78 143ZM32 93L42 116L33 143L24 116ZM218 100L231 115L218 137L205 115Z" />
          <path fill="#ffefac" d="M98 127L106 143L98 166L90 143ZM168 129L174 142L168 158L162 142Z" />
        </g>
      </svg>
      <svg className="scene-se" viewBox="0 0 240 190" focusable="false">
        <path fill="#392037" d="M45 36H59V150H45ZM203 38H218V150H203ZM30 110H226V161H30Z" />
        <path fill="#a64542" d="M35 115H220V146H35Z" />
        <path fill="#ffb253" d="M28 107H229V116H28ZM41 123H211V127H41Z" />
        <circle cx="75" cy="151" r="26" fill="#2b1935" stroke="#ce754f" strokeWidth="7" />
        <path stroke="#ce754f" strokeWidth="5" d="M75 125V177M49 151H101" />
        <path fill="#fa8745" d="M62 106Q56 78 82 85Q96 51 113 83Q137 76 134 106Z" />
        <path fill="#86bb53" d="M129 106Q120 72 151 79Q178 46 188 86Q211 82 203 106Z" />
        <path fill="#d3395b" d="M55 14H210L237 55Q231 82 201 63Q182 83 164 63Q144 82 128 63Q107 82 90 63Q69 83 54 63Q29 82 18 55Z" />
        <path fill="#ffcc86" d="M79 14H105L90 63Q69 83 54 63ZM129 14H158L164 63Q144 82 128 63ZM183 14H210L237 55Q231 82 201 63Z" />
      </svg>
    </>
  );
}

// Immutable scenery stays out of the table's turn and selection updates.
const scenes: Record<ThemeId, ReactElement> = {
  harbor: <Harbor />,
  blossom: <CherryBlossom />,
  bamboo: <BambooGarden />,
  market: <MidnightMarket />,
};

export function TableArt({ theme }: { theme: ThemeId }) {
  return (
    <span className="table-art" aria-hidden="true">
      {scenes[theme]}
    </span>
  );
}
