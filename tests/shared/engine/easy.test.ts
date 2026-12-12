// Spec 016 AC-6: Easy mode adds a short "how to answer" hint; nothing else changes.
import { describe, expect, it } from 'vitest';
import { setEasy } from '@shared/engine';
import { converse } from '../../helpers/run';

const TO_SIZE = ['naya ration card banwana hai', 'Gaya'];
describe('Easy mode hints', () => {
  it('area, count, name and yes/no questions get a hint', () => {
    expect(converse(TO_SIZE, 'hi', { easy: true }).last.text).toContain('गाँव या शहर बोलिए');
    expect(converse([...TO_SIZE, 'gaon'], 'hi', { easy: true }).last.text).toContain('बस संख्या बोलिए');
    expect(converse([...TO_SIZE, 'gaon', '1'], 'hi', { easy: true }).last.text).toContain('नाम धीरे-धीरे');
    expect(converse([...TO_SIZE, 'gaon', '1', 'Ramesh', '38'], 'en', { easy: true }).last.text).toContain('Just say yes or no');
  });
  it('no hint when off', () => {
    expect(converse([...TO_SIZE, 'gaon'], 'hi').last.text).not.toContain('बस संख्या');
  });
  it('toggle goes through the reducer and can be turned off', () => {
    const { state } = converse(TO_SIZE);
    expect(setEasy(state, true).easy).toBe(true);
    expect(setEasy(setEasy(state, true), false).easy).toBeUndefined();
  });
});
