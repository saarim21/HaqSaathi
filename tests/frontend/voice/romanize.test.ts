import { describe, it, expect } from 'vitest';
import { romanize } from '@frontend/features/voice/romanize';

const cases: Array<[string, string]> = [
  ['नमस्ते', 'namaste'], ['मैं', 'main'], ['हूँ', 'hoon'], ['बिहार', 'bihaar'], ['राशन', 'raashan'], ['कार्ड', 'kaard'],
  ['बनवाने', 'banvaane'], ['आपकी', 'aapki'], ['मदद', 'madad'], ['करूँगा', 'karoongaa'], ['नहीं', 'nahin'], ['करता', 'kartaa'], ['हेल्पलाइन', 'helplaain'], ['अंदर', 'andar'],
  ['नंबर', 'nambar'], ['जानकारी', 'jaankaari'], ['रहते', 'rahte'], ['परिवार', 'parivaar'], ['पत्नी', 'patni'], ['क्या', 'kyaa'],
  ['सामान्य', 'saamaanya'], ['प्रमाण', 'pramaan'], ['समझ', 'samajh'], ['ज़िले', 'zile'], ['हक़साथी', 'haksaathi'], ['उम्र', 'umr'],
];

describe('romanize (speech only)', () => {
  it.each(cases)('%s → %s', (dev, roman) => expect(romanize(dev)).toBe(roman));
  it('keeps Latin, digits and turns danda into a full stop', () => {
    expect(romanize('हेल्पलाइन: 1800-3456-194। OTP नहीं।')).toBe('helplaain: 1800-3456-194. OTP nahin.');
    expect(romanize('आप बिहार के किस ज़िले में रहते हैं?')).toBe('aap bihaar ke kis zile men rahte hain?');
  });
});
