// Saathi, drawn as pixel art from the supplied mascot (spec 017 AC-10). Each part is its own group so it
// can animate: the waving arm, eyes, mouth and mic badge. Animation lives in index.css (.saathi-*).
export type SaathiMood = 'idle' | 'listening' | 'thinking' | 'speaking' | 'confused' | 'happy';

const O = '#5a5233'; // outline
const R = '#ebe1b3'; // paper rim
const B = '#a8865a'; // face border
const F = '#fcebd3'; // face
const D = '#1d4639'; // dark green
const L = '#e3c4ec'; // lilac
const P = '#f3a19c'; // blush

type Span = [y: number, x0: number, x1: number];
const spans = (rows: Span[], fill: string, key: string) => rows.map(([y, a, b]) => <rect key={`${key}${y}`} x={a} y={y} width={b - a + 1} height={1} fill={fill} />);
const inset = (rows: Span[]): Span[] => rows.slice(1, -1).map(([y, a, b]) => [y, a + 1, b - 1]);

// Head: rounded sheet with the top-right corner folded over.
const headR = [23, 24, 25, 26, 27, 28, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29, 28, 27];
const headL = [6, 5, 4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 5];
const HEAD: Span[] = headR.map((r, i) => [i + 2, headL[i], r]);
const FACE: Span[] = [[5, 8, 20], [6, 7, 21], [7, 6, 21], [8, 6, 21], [9, 6, 25], [10, 6, 26], [11, 6, 26], [12, 6, 26], [13, 6, 26], [14, 6, 26], [15, 6, 26], [16, 7, 25], [17, 8, 24]];
const FOLD: Span[] = [[3, 23, 23], [4, 23, 24], [5, 23, 25], [6, 23, 26], [7, 23, 27]];
const BODY: Span[] = [[20, 11, 22], [21, 11, 22], [22, 11, 22], [23, 11, 22], [24, 11, 22], [25, 11, 22], [26, 11, 22], [27, 12, 21]];
const BADGE: Span[] = [[21, 15, 18], [22, 14, 19], [23, 14, 19], [24, 14, 19], [25, 15, 18]];
const ARM_L: Span[] = [[22, 8, 11], [23, 7, 11], [24, 7, 11], [25, 8, 11]];
const ARM_R: Span[] = [[18, 25, 27], [19, 24, 28], [20, 23, 28], [21, 22, 27], [22, 22, 25]];

export function SaathiSprite({ mood = 'idle', className = '' }: { mood?: SaathiMood; className?: string }) {
  const eyesOpen = mood === 'listening' || mood === 'thinking' || mood === 'confused';
  return (
    <svg viewBox="0 0 33 31" className={`saathi saathi-${mood} ${className}`} shapeRendering="crispEdges" aria-hidden>
      <g className="saathi-all">
        <g className="saathi-arm-l">{spans(ARM_L, O, 'alo')}{spans(inset(ARM_L), R, 'ali')}</g>
        {spans(BODY, O, 'bo')}{spans(inset(BODY), R, 'bi')}
        <g className="saathi-badge">
          {spans(BADGE, L, 'bd')}
          <rect x={16} y={21} width={2} height={3} fill={D} /><rect x={15} y={23} width={1} height={1} fill={D} /><rect x={18} y={23} width={1} height={1} fill={D} />
          <rect x={15} y={24} width={4} height={1} fill={D} /><rect x={16} y={25} width={2} height={1} fill={D} />
        </g>
        <rect x={12} y={28} width={4} height={2} fill={D} /><rect x={18} y={28} width={4} height={2} fill={D} />
        <g className="saathi-arm-r">{spans(ARM_R, O, 'aro')}{spans(inset(ARM_R), R, 'ari')}</g>
        <g className="saathi-head">
          {spans(HEAD, O, 'ho')}{spans(inset(HEAD), R, 'hi')}
          {spans(FACE, B, 'fo')}{spans(inset(FACE), F, 'fi')}
          {/* folded corner: lilac with a dark-green edge */}
          {spans(FOLD, L, 'fl')}
          <rect x={22} y={2} width={1} height={7} fill={D} /><rect x={22} y={8} width={8} height={1} fill={D} />
          {headR.slice(0, 7).map((r, i) => <rect key={`fe${i}`} x={r} y={i + 2} width={1} height={1} fill={D} />)}
          <rect x={8} y={12} width={3} height={2} fill={P} className="saathi-blush" /><rect x={22} y={12} width={3} height={2} fill={P} className="saathi-blush" />
          {eyesOpen ? (
            <g className="saathi-eyes-open"><rect x={11} y={mood === 'thinking' ? 9 : 10} width={2} height={2} fill={D} /><rect x={20} y={mood === 'thinking' ? 9 : 10} width={2} height={2} fill={D} /></g>
          ) : (
            <g><rect x={10} y={11} width={3} height={1} fill={D} /><rect x={20} y={11} width={3} height={1} fill={D} /></g>
          )}
          {mood === 'confused' ? <rect x={15} y={14} width={3} height={1} fill={D} /> : (
            <g className="saathi-smile"><rect x={14} y={13} width={1} height={1} fill={D} /><rect x={15} y={14} width={3} height={1} fill={D} /><rect x={18} y={13} width={1} height={1} fill={D} /></g>
          )}
          {mood === 'speaking' && <g className="saathi-mouth-open"><rect x={15} y={13} width={3} height={2} fill={D} /><rect x={16} y={14} width={1} height={1} fill={P} /></g>}
        </g>
        {mood === 'thinking' && <g className="saathi-dots" fill={D}><rect x={29} y={0} width={1} height={1} /><rect x={31} y={0} width={1} height={1} /><rect x={27} y={0} width={1} height={1} /></g>}
        {mood === 'confused' && <g fill={D}><rect x={30} y={0} width={2} height={1} /><rect x={31} y={1} width={1} height={1} /><rect x={30} y={2} width={1} height={1} /><rect x={30} y={4} width={1} height={1} /></g>}
      </g>
    </svg>
  );
}
