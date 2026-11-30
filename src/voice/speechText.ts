// Turns display text into something a voice reads naturally (pure; unit-tested).

/** Remove symbols voices read literally ("comma", "slash", "bracket") and expand a few forms. */
export function speechText(text: string, lang: 'hi' | 'en'): string {
  const or = lang === 'hi' ? ' या ' : ' or ';
  return text
    .replace(/https?:\/\//g, '')
    .replace(/([\p{L}\p{M}])\s*\/\s*([\p{L}\p{M}])/gu, `$1${or}$2`) // पिछड़ा/अति → पिछड़ा या अति
    .replace(/[()[\]{}]/g, ', ')
    .replace(/(\p{L})[’‘`](\p{L})/gu, "$1'$2") // keep contractions whole: I'll, don't, wife's
    .replace(/'(?!\p{L})|(?<!\p{L})'/gu, ' ') // drop quote marks, not apostrophes inside words
    .replace(/[“”"‘’`*_#|~^<>•·★⚠✓✗→←↗↺■🎙🔇🔊📄🎬]/gu, ' ')
    .replace(/\p{Extended_Pictographic}/gu, ' ')
    .replace(/[—–]/g, ', ')
    .replace(/…/g, '. ')
    .replace(/\s*:\s*/g, ', ')
    .replace(/\s*;\s*/g, ', ')
    .replace(/(\s*,\s*)+/g, ', ')
    .replace(/,\s*([।.?!])/g, '$1')
    .replace(/^\s*,\s*/, '')
    .replace(/([?!।.])\s*,/g, '$1')
    .replace(/,\s*$/, '')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,।.?!])/g, '$1')
    .trim();
}

/** Split into sentence-sized chunks (Chrome may cut off long utterances). */
export function splitForSpeech(text: string, max = 180): string[] {
  // Split after । ? ! or a full stop followed by a space, so "rconline.bihar.gov.in" stays whole.
  const sentences = text.split(/(?<=[।?!])\s*|(?<=\.)\s+/).map((s) => s.trim()).filter(Boolean);
  const out: string[] = [];
  for (const s of sentences) {
    if (s.length <= max) { out.push(s); continue; }
    let rest = s;
    while (rest.length > max) {
      const cut = rest.lastIndexOf(',', max) > 40 ? rest.lastIndexOf(',', max) + 1 : rest.lastIndexOf(' ', max);
      out.push(rest.slice(0, cut > 0 ? cut : max).trim());
      rest = rest.slice(cut > 0 ? cut : max).trim();
    }
    if (rest) out.push(rest);
  }
  return out;
}
