import { EmbeddedChunk } from "../types.js";

export interface ScoredChunk {
  chunk: EmbeddedChunk;
  score: number;
}

export class InMemoryVectorStore {
  private readonly chunksById = new Map<string, EmbeddedChunk>();

  upsertMany(chunks: EmbeddedChunk[]): void {
    for (const chunk of chunks) {
      this.chunksById.set(chunk.chunkId, chunk);
    }
  }

  count(): number {
    return this.chunksById.size;
  }

  search(params: {
    queryEmbedding: number[];
    topK: number;
    category?: string;
  }): ScoredChunk[] {
    const { queryEmbedding, topK, category } = params;
    const candidates = Array.from(this.chunksById.values()).filter((chunk) =>
      category ? chunk.category === category : true
    );

    const scored = candidates.map((chunk) => ({
      chunk,
      score: cosineSimilarity(queryEmbedding, chunk.embedding)
    }));

    return scored.sort((a, b) => b.score - a.score).slice(0, topK);
  }
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) {
    return -1;
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  if (normA === 0 || normB === 0) {
    return -1;
  }

  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
