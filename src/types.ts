export interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
}

export interface FaqChunk {
  chunkId: string;
  faqId: string;
  category: string;
  question: string;
  answer: string;
  text: string;
}

export interface EmbeddedChunk extends FaqChunk {
  embedding: number[];
}

export interface QueryRequest {
  question: string;
  top_k?: number;
  category?: string;
}

export interface QueryResponse {
  answer: string;
  sources: string[];
  latency_ms: number;
}
