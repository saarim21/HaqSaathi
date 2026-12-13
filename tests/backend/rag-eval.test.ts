// Spec 019 AC-18: retrieval eval on the real Aadhaar index with the local embedding model.
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { indexesFor, retrieve } from '../../backend/src/features/rag/retrieve';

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
    const idx = indexesFor('aadhaar');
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
    console.log(`aadhaar top1 ${top1}/${Q.length}, top3 ${top3}/${Q.length}`);
    expect(top3 / Q.length, miss.join('\n')).toBeGreaterThanOrEqual(0.95);
    expect(top1 / Q.length).toBeGreaterThanOrEqual(0.9);
  }, 60_000);
  it('off-topic questions match nothing', async () => {
    for (const q of OFF) expect((await retrieve(q, null, indexesFor('aadhaar'))).hits, q).toEqual([]);
  });
});

// Spec 019 AC-21: the ration-card document.
const G = 'source-backed-reference-grain', M = 'source-backed-reference-mera', BR = 'source-backed-reference-bihar';
const RQ: [string, string[]][] = [
  ['how much grain do we get per person', [G]], ['kitna anaj milega', [G]], ['har mahine kitna rashan milta hai', [G]], ['प्रति व्यक्ति कितना अनाज मिलता है', [G]],
  ['AAY card par kitne kg', [G]], ['how many kg for PHH', [G]], ['who is eligible for a ration card', [G]], ['ration card ke liye kaun patr hai', [G]],
  ['who should be the head of family on the card', [G]], ['mukhiya kaun banega', [G]], ['राशन कार्ड में मुखिया कौन होगा', [G]],
  ['what is the mera ration app', [M]], ['can I take ration in another state', [M]], ['dusre rajya mein ration le sakte hain', [M]], ['दूसरे राज्य में राशन कैसे लें', [M]],
  ['how to complain about ration dealer', [M]], ['ration ki shikayat kaise kare', [M]], ['राशन की शिकायत कहाँ करें', [M]], ['nearby fair price shop', [M]], ['what is ONORC', [M]],
  ['how to apply for a new ration card in Bihar', [BR]], ['bihar me naya ration card kaise banaye', [BR]], ['family alag karni hai, naya card', [BR]], ['RC online Bihar website', [BR]],
];
const ROFF = ['what is the weather today', 'tell me a joke', 'bijli ka bill', 'gas connection kaise milega', 'aadhaar me naam galat hai'];
describe.skipIf(!existsSync('shared/kb/ration/index.json') || !existsSync('models/Xenova'))('Ration retrieval eval (AC-21)', () => {
  it('expected section in top 3 for ≥95%, first for ≥85%; guidance never returned', async () => {
    const idx = indexesFor('ration');
    let top1 = 0, top3 = 0; const miss: string[] = [];
    for (const [q, want] of RQ) {
      const r = await retrieve(q, null, idx);
      expect(r.hits.some((h) => h.chunk.guidance)).toBe(false);
      const ids = r.hits.map((h) => h.chunk.id);
      const ok = (id?: string) => !!id && want.some((w) => id.startsWith(w));
      if (ok(ids[0])) top1++; else miss.push(`top1 ${q} → ${ids[0]}`);
      if (ids.slice(0, 3).some(ok)) top3++; else miss.push(`top3 ${q} → ${ids.slice(0, 3).join(', ')}`);
    }
    console.log(`ration top1 ${top1}/${RQ.length}, top3 ${top3}/${RQ.length}`);
    expect(top3 / RQ.length, miss.join('\n')).toBeGreaterThanOrEqual(0.95);
    expect(top1 / RQ.length, miss.join('\n')).toBeGreaterThanOrEqual(0.85);
  }, 60_000);
  it('off-topic questions (Aadhaar included) match nothing in the ration document', async () => {
    const out: string[] = [];
    for (const q of ROFF) { const h = (await retrieve(q, null, indexesFor('ration'))).hits; if (h.length) out.push(`${q} → ${h[0].chunk.id}`); }
    expect(out).toEqual([]);
  });
});
