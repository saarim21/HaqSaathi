// Devanagari → Roman Hindi, ONLY for speech on browsers that drop Devanagari before the
// voice sees it (Chrome + macOS Lekha). Display text stays in Devanagari.
// Pure function; implements the common Hindi rule of dropping the inherent "a" (schwa).

const CONS: Record<string, string> = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'n',
  'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'n',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
  'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
  'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm',
  'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
  'क़': 'k', 'ख़': 'kh', 'ग़': 'g', 'ज़': 'z', 'फ़': 'f', 'ड़': 'r', 'ढ़': 'rh', 'य़': 'y',
};
const VOWELS: Record<string, string> = {
  'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'i', 'उ': 'u', 'ऊ': 'oo', 'ऋ': 'ri',
  'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऑ': 'o', 'ऍ': 'e',
};
const MATRAS: Record<string, string> = {
  'ा': 'aa', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri',
  'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e',
};
const VIRAMA = '्';
const NUKTA = '़';
const ANUSVARA = 'ं';
const CHANDRABINDU = 'ँ';
const VISARGA = 'ः';
const DIGITS = '०१२३४५६७८९';

type Unit = { kind: 'C'; c: string; v: string | null; halant: boolean } | { kind: 'V'; v: string } | { kind: 'N' } | { kind: 'H' };

function parseWord(w: string): Unit[] {
  const units: Unit[] = [];
  const chars = [...w.normalize('NFD').replace(/(.)़/g, (_m, c) => (c + NUKTA).normalize('NFC'))];
  for (let i = 0; i < chars.length; i++) {
    let ch = chars[i];
    if (chars[i + 1] === NUKTA) { ch = ch + NUKTA; i++; }
    if (CONS[ch] !== undefined) units.push({ kind: 'C', c: CONS[ch], v: null, halant: false });
    else if (VOWELS[ch] !== undefined) units.push({ kind: 'V', v: VOWELS[ch] });
    else if (MATRAS[ch] !== undefined) { const u = units[units.length - 1]; if (u?.kind === 'C') u.v = MATRAS[ch]; }
    else if (ch === VIRAMA) { const u = units[units.length - 1]; if (u?.kind === 'C') u.halant = true; }
    else if (ch === ANUSVARA || ch === CHANDRABINDU) units.push({ kind: 'N' });
    else if (ch === VISARGA) units.push({ kind: 'H' });
  }
  return units;
}

function romanizeWord(w: string): string {
  const u = parseWord(w);
  const cons = u.map((x, i) => (x.kind === 'C' ? i : -1)).filter((i) => i >= 0);
  // Which consonants keep their inherent "a"?
  const keepA = new Set<number>();
  const isVowelish = (x?: Unit) => !!x && (x.kind === 'V' || (x.kind === 'C' && !x.halant && (x.v !== null || keepA.has(u.indexOf(x)))));
  for (const i of cons) {
    const x = u[i] as Extract<Unit, { kind: 'C' }>;
    if (x.v !== null || x.halant) continue;
    const next = u[i + 1];
    const isLast = cons[cons.length - 1] === i && !u.slice(i + 1).some((y) => y.kind === 'V');
    if (isLast) {
      const prevC = u[i - 1];
      if (u.length === 1) keepA.add(i); // a lone consonant word ("न") keeps it: "na"
      else if (prevC?.kind === 'C' && prevC.halant && (x.c === 'y' || x.c === 'v')) keepA.add(i); // "saamaanya", "kaarya"
      continue; // otherwise final schwa dropped: "raam", "madad"
    }
    if (next?.kind === 'N' || next?.kind === 'H') { keepA.add(i); continue; }
    if (next?.kind === 'C' && next.halant) { keepA.add(i); continue; } // before a cluster: "sasta" not "sst"
    // After a mid-word cluster, before consonant+vowel: "help-laain" (not the onset in "pramaan")
    const p1 = u[i - 1];
    if (p1?.kind === 'C' && p1.halant && i >= 2 && isVowelish(u[i - 2]) && next?.kind === 'C' && next.v !== null) continue;
    // Medial deletion: V C a C V → drop the "a" ("kamra", "samjhe")
    const prev = u[i - 1];
    const afterNext = u[i + 2];
    const nextHasVowel = next?.kind === 'C' && (next.v !== null || cons[cons.length - 1] !== i + 1);
    if (i > 0 && isVowelish(prev) && next?.kind === 'C' && nextHasVowel && next.v !== null && afterNext?.kind !== 'N') continue;
    keepA.add(i);
  }
  let out = '';
  u.forEach((x, i) => {
    if (x.kind === 'C') out += x.c + (x.v ?? (keepA.has(i) ? 'a' : ''));
    else if (x.kind === 'V') out += x.v;
    else if (x.kind === 'N') {
      const next = u[i + 1];
      out += next?.kind === 'C' && /^(p|b|m)/.test(next.c) ? 'm' : 'n';
    } else out += 'h';
  });
  return out;
}

/** Romanize every Devanagari run in the text; leaves Latin, digits and punctuation alone. */
export function romanize(text: string): string {
  return text
    .replace(/[०-९]/g, (d) => String(DIGITS.indexOf(d)))
    .replace(/[ऀ-ॿ]+/g, (w) => (/^[।॥]+$/.test(w) ? '.' : romanizeWord(w.replace(/[।॥]/g, '')) + (/[।॥]$/.test(w) ? '.' : '')))
    .replace(/।|॥/g, '.');
}

export const hasDevanagari = (s: string) => /[ऀ-ॿ]/.test(s);
