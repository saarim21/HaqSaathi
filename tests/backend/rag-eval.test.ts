// Spec 019 AC-18: retrieval eval on the real Aadhaar index with the local embedding model.
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadIndexes, retrieve } from '../../backend/src/features/rag/retrieve';

const N = 'name-corrections-and-changes', A = 'address-change', P = 'current-aadhaar-app-routes', C = 'children-and-date-of-birth', B = 'biometrics-downloads-and-request-problems', F = 'charges-and-document-refresh';
// [question, expected section(s)]: mobile questions may also land on the address section (same app table).
const Q: [string, string[]][] = [
  ['my name is spelled wrong in aadhaar', [N]], ['aadhar me naam galat hai', [N]], ['आधार में नाम गलत है', [N]], ['how do I change my full name', [N]],
  ['naam ki spelling theek karni hai', [N]], ['I got married, how to change surname in aadhaar', [N]], ['shaadi ke baad naam badalna hai', [N]],
  ['I already changed my name twice, can I change again', [N]], ['operator typed my name wrong', [N]], ['gazette notification for name change', [N]],
  ['how to change address in aadhaar', [A]], ['aadhar ka pata badalna hai', [A]], ['आधार में पता कैसे बदलें', [A]], ['I have no address proof in my name', [A]],
  ['ghar badal gaya naya address dalna hai', [A]], ['can I use my father address', [A]], ['I dont have a smartphone, how to update address', [A]], ['head of family address update', [A]],
  ['how to change mobile number in aadhaar', [P, A]], ['purana number band hai', [P, A]], ['mobile number link karna hai', [P, A]], ['मोबाइल नंबर बदलना है', [P, A]], ['can I update address in the aadhaar app', [P, A]],
  ['my child is recorded as baby of', [C]], ['date of birth wrong in aadhaar', [C]], ['janm tithi galat hai', [C]], ['जन्मतिथि गलत है आधार में', [C]], ['child aadhaar enrolment', [C]], ['bacche ka aadhar banana hai', [C]], ['when was I born is wrong', [C]],
  ['aadhaar card kho gaya', [B]], ['I lost my aadhaar card', [B]], ['how to download e-aadhaar', [B]], ['fingerprint not working', [B]], ['ungli ke nishan nahi aa rahe', [B]], ['address update rejected', [B, A]], ['update reject ho gaya', [B, A]], ['my request is pending for months', [B]],
  ['how much does aadhaar update cost', [F]], ['aadhar update ki fees kitni hai', [F]], ['is address update free', [F]], ['biometric update charge', [F]],
];
const OFF = ['how to make a ration card', 'what is the weather today', 'tell me a joke', 'bijli ka bill', 'gas connection kaise milega'];

const ready = existsSync('shared/kb/aadhaar/index.json') && existsSync('models/Xenova');
describe.skipIf(!ready)('Aadhaar retrieval eval (AC-18)', () => {
  it('expected section in top 3 for ≥95%, first for ≥90%; guidance never returned', async () => {
    const idx = loadIndexes();
    let top1 = 0, top3 = 0; const miss: string[] = [];
    for (const [q, want] of Q) {
      const r = await retrieve(q, null, idx);
      expect(r.vectorUsed, 'local model did not load').toBe(true);
      const ids = r.hits.map((h) => h.chunk.id);
      expect(r.hits.some((h) => h.chunk.guidance)).toBe(false);
      const ok = (id?: string) => !!id && want.some((w) => id.startsWith(w));
      if (ok(ids[0])) top1++;
      if (ids.slice(0, 3).some(ok)) top3++; else miss.push(`${q} → ${ids.slice(0, 3).join(', ')}`);
    }
    expect(top3 / Q.length, miss.join('\n')).toBeGreaterThanOrEqual(0.95);
    expect(top1 / Q.length).toBeGreaterThanOrEqual(0.9);
  }, 60_000);
  it('off-topic questions match nothing', async () => {
    for (const q of OFF) expect((await retrieve(q, null)).hits, q).toEqual([]);
  });
});
