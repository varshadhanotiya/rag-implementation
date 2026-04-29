import { FaqChunk, FaqItem } from "../types.js";

export function buildFaqChunks(faqs: FaqItem[]): FaqChunk[] {
  return faqs.map((faq) => ({
    chunkId: `${faq.id}#0`,
    faqId: faq.id,
    category: faq.category,
    question: faq.question,
    answer: faq.answer,
    text: `Category: ${faq.category}\nQuestion: ${faq.question}\nAnswer: ${faq.answer}`
  }));
}
