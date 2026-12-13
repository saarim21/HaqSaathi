// Spec 019 AC-6: `npm run rag:build` → shared/kb/<topic>/index.json (chunks + vectors + doc hash).
// `npm run rag:model` only downloads the embedding model into ./models (used by the Docker build).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chunkDoc, docHash } from './chunk.js';
import { embed, loadModel, MODEL_ID } from './embed.js';
import { KB_DIR, TOPICS, type IndexFile } from './retrieve.js';

async function main() {
  if (process.argv.includes('--model-only')) {
    if (!(await loadModel(true))) { console.error('model download failed'); process.exit(1); }
    console.log(`model ready: ${MODEL_ID}`);
    return;
  }
  for (const topic of TOPICS) {
    const doc = path.join(KB_DIR, topic, `${topic}.md`);
    if (!existsSync(doc)) { console.log(`skip ${topic}: no ${doc}`); continue; }
    const md = readFileSync(doc, 'utf8');
    const chunks = chunkDoc(md);
    const vectors = await embed(chunks.map((c) => c.indexText), 'passage', true);
    if (!vectors) console.warn('no embedding model: index has keyword search only');
    const out: IndexFile = {
      topic, docHash: docHash(md), model: vectors ? MODEL_ID : 'none',
      chunks: chunks.map((c, i) => ({ ...c, vector: vectors ? vectors[i].map((x) => Math.round(x * 1e4) / 1e4) : null })),
    };
    writeFileSync(path.join(KB_DIR, topic, 'index.json'), JSON.stringify(out));
    const sizes = chunks.map((c) => c.text.length);
    console.log(`${topic}: ${chunks.length} chunks, ${Math.min(...sizes)}–${Math.max(...sizes)} chars, model ${out.model}`);
  }
}

if (process.argv[1]?.endsWith('build.js')) void main();
