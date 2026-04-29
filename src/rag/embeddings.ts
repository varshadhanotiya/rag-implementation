import { openai } from "./llmClient.js";
import { config } from "../config.js";

export async function embedText(input: string): Promise<number[]> {
  if (config.aiMode === "local") {
    return embedTextLocal(input);
  }
  if (!config.openAiApiKey) {
    throw new Error("OPENAI_API_KEY is required when AI_MODE=openai.");
  }

  const response = await openai.embeddings.create({
    model: config.embeddingModel,
    input
  });

  const [embedding] = response.data;
  if (!embedding?.embedding) {
    throw new Error("Embedding generation returned no vectors.");
  }
  return embedding.embedding;
}

export async function embedTexts(inputs: string[]): Promise<number[][]> {
  if (inputs.length === 0) {
    return [];
  }

  if (config.aiMode === "local") {
    return inputs.map((input) => embedTextLocal(input));
  }
  if (!config.openAiApiKey) {
    throw new Error("OPENAI_API_KEY is required when AI_MODE=openai.");
  }

  const response = await openai.embeddings.create({
    model: config.embeddingModel,
    input: inputs
  });

  const embeddings = response.data.map((item) => item.embedding);
  if (embeddings.length !== inputs.length) {
    throw new Error("Embedding count mismatch from provider.");
  }
  return embeddings;
}

function embedTextLocal(input: string): number[] {
  const dims = 384;
  const vector = new Array<number>(dims).fill(0);
  const tokens = tokenize(input);

  for (const token of tokens) {
    const idx = fnv1aHash(token) % dims;
    vector[idx] += 1;
  }

  const norm = Math.sqrt(vector.reduce((acc, value) => acc + value * value, 0));
  if (norm === 0) {
    return vector;
  }
  return vector.map((value) => value / norm);
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 1);
}

function fnv1aHash(value: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}
