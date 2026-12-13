// Spec 019 AC-7, AC-10: local multilingual embeddings (no key). Loaded lazily from the image;
// if the model can't load, callers get null and search falls back to BM25 only.
import path from 'node:path';

export const MODEL_ID = 'Xenova/multilingual-e5-small';
export const MODEL_DIR = path.resolve(process.env.RAG_MODEL_DIR ?? 'models');
type Extractor = (texts: string | string[], opts: { pooling: 'mean'; normalize: boolean }) => Promise<{ tolist: () => number[][] }>;

let loading: Promise<Extractor | null> | null = null;
let warned = false;

/** allowDownload: only the build step (rag:model / rag:build) fetches the model; the running server never does. */
export function loadModel(allowDownload = false): Promise<Extractor | null> {
  loading ??= (async () => {
    try {
      const { pipeline, env } = await import('@huggingface/transformers');
      env.cacheDir = MODEL_DIR;
      env.allowRemoteModels = allowDownload;
      return (await pipeline('feature-extraction', MODEL_ID, { dtype: 'q8' })) as unknown as Extractor;
    } catch (err) {
      if (!warned) { warned = true; console.warn(`[rag] embedding model unavailable, using keyword search only: ${(err as Error).message.slice(0, 120)}`); }
      loading = null; // allow a later retry (e.g. after the build step fetched it)
      return null;
    }
  })();
  return loading;
}

/** e5 wants "query: " / "passage: " prefixes. Returns unit vectors, or null when the model is unavailable. */
export async function embed(texts: string[], kind: 'query' | 'passage', allowDownload = false): Promise<number[][] | null> {
  const ext = await loadModel(allowDownload);
  if (!ext) return null;
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += 16) {
    const batch = texts.slice(i, i + 16).map((t) => `${kind}: ${t}`);
    out.push(...(await ext(batch, { pooling: 'mean', normalize: true })).tolist());
  }
  return out;
}
