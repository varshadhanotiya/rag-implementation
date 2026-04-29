import { Router } from "express";
import { z } from "zod";
import { embedText } from "../rag/embeddings.js";
import { generateGroundedAnswer } from "../rag/generate.js";
import { vectorStore } from "../store.js";

const queryBodySchema = z.object({
  question: z.string().trim().min(1, "question is required"),
  top_k: z.number().int().min(1).max(10).optional(),
  category: z.string().trim().min(1).optional()
});

const queryRouter = Router();

queryRouter.post("/", async (req, res, next) => {
  const startedAt = performance.now();

  try {
    const body = queryBodySchema.parse(req.body);
    const topK = body.top_k ?? 3;

    if (vectorStore.count() === 0) {
      return res.status(409).json({
        error: "Vector store is empty. Call POST /ingest first."
      });
    }

    const queryEmbedding = await embedText(body.question);
    const retrieved = vectorStore.search({
      queryEmbedding,
      topK,
      category: body.category
    });

    const answer =
      retrieved.length === 0
        ? "I do not have enough information from the provided FAQs to answer that."
        : await generateGroundedAnswer(body.question, retrieved);

    const latencyMs = Math.round(performance.now() - startedAt);
    const sources = Array.from(new Set(retrieved.map(({ chunk }) => chunk.faqId)));

    return res.status(200).json({
      answer,
      sources,
      latency_ms: latencyMs
    });
  } catch (error) {
    next(error);
  }
});

export { queryRouter };
