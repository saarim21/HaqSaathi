import { describe, it, expect } from 'vitest';
import { speechText, splitForSpeech } from '@frontend/features/voice/speechText';

describe('speech text cleanup', () => {
  it('drops brackets, colons and symbols that voices read aloud', () => {
    const out = speechText('पत्नी का नाम क्या है? (जैसा आधार पर लिखा है)', 'hi');
    expect(out).not.toMatch(/[()]/);
    expect(out).toContain('जैसा आधार पर लिखा है');
    expect(speechText('★ Head · ✓ Verified: yes', 'en')).toBe('Head Verified, yes');
  });
  it('keeps contractions whole but drops quote marks', () => {
    expect(speechText("OK, I'll speak English now.", 'en')).toBe("OK, I'll speak English now.");
    expect(speechText('For example: "district is Patna" or "wife’s age is 30".', 'en')).toBe("For example, district is Patna or wife's age is 30.");
  });
  it('reads a slash between words as "or"', () => {
    expect(speechText('पिछड़ा/अति पिछड़ा', 'hi')).toBe('पिछड़ा या अति पिछड़ा');
    expect(speechText('BC/EBC', 'en')).toBe('BC or EBC');
  });
  it('splits sentences but keeps a web address whole', () => {
    const parts = splitForSpeech('ऑनलाइन आवेदन यहाँ होता है, rconline.bihar.gov.in. आप RTPS पर भी जा सकते हैं। ठीक है?');
    expect(parts).toEqual(['ऑनलाइन आवेदन यहाँ होता है, rconline.bihar.gov.in.', 'आप RTPS पर भी जा सकते हैं।', 'ठीक है?']);
  });
  it('keeps each chunk short', () => {
    const long = Array(40).fill('शब्द').join(' ') + ', ' + Array(40).fill('शब्द').join(' ') + '।';
    for (const p of splitForSpeech(long)) expect(p.length).toBeLessThanOrEqual(180);
  });
});

import { rankVoices } from '@frontend/features/voice/tts';
const v = (name: string, lang: string, localService = true) => ({ name, lang, localService, default: false, voiceURI: name }) as SpeechSynthesisVoice;

describe('voice ranking', () => {
  const all = [v('Lekha', 'hi-IN'), v('Google हिन्दी', 'hi-IN', false), v('Lekha (Enhanced)', 'hi-IN'), v('Samantha', 'en-US'), v('Rishi', 'en-IN'), v('Google UK English Female', 'en-GB', false)];
  it('prefers Google, then Enhanced, then plain on-device for Hindi; never a non-Hindi voice', () => {
    expect(rankVoices(all, 'hi').map((x) => x.name)).toEqual(['Google हिन्दी', 'Lekha (Enhanced)', 'Lekha']);
  });
  it('prefers a Google voice for English, then on-device Indian English', () => {
    expect(rankVoices(all, 'en').map((x) => x.name)).toEqual(['Google UK English Female', 'Rishi', 'Samantha']);
    expect(rankVoices([v('Rishi', 'en-IN'), v('Samantha', 'en-US')], 'en')[0].name).toBe('Rishi');
  });
  it('returns nothing when the device has no Hindi voice', () => {
    expect(rankVoices([v('Samantha', 'en-US')], 'hi')).toEqual([]);
  });
});
