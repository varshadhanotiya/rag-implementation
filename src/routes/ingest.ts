import { Router } from "express";
import { z } from "zod";
import rawFaqs from "../../data/beem_faqs.json" with { type: "json" };
import { buildFaqChunks } from "../rag/chunking.js";
import { embedTexts } from "../rag/embeddings.js";
import { vectorStore } from "../store.js";

const faqSchema = z.object({
  id: z.string().min(1),
  category: z.string().min(1),
  question: z.string().min(1),
  answer: z.string().min(1)
});
const faqArraySchema = z.array(faqSchema);

const ingestRouter = Router();

ingestRouter.post("/", async (_req, res, next) => {
  try {
    const parsedFaqs = faqArraySchema.parse(rawFaqs);
    const chunks = buildFaqChunks(parsedFaqs);
    const embeddings = await embedTexts(chunks.map((chunk) => chunk.text));

    const embeddedChunks = chunks.map((chunk, idx) => ({
      ...chunk,
      embedding: embeddings[idx]
    }));

    vectorStore.upsertMany(embeddedChunks);

    res.status(200).json({
      message: "Ingestion completed.",
      ingested_chunks: embeddedChunks.length,
      total_chunks: vectorStore.count()
    });
  } catch (error) {
    next(error);
  }
});

export { ingestRouter };
