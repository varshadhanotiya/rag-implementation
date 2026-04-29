import { openai } from "./llmClient.js";
import { config } from "../config.js";
import { ScoredChunk } from "./vectorStore.js";

export async function generateGroundedAnswer(
  question: string,
  retrieved: ScoredChunk[]
): Promise<string> {
  if (config.aiMode === "local") {
    return generateGroundedAnswerLocal(question, retrieved);
  }
  if (!config.openAiApiKey) {
    throw new Error("OPENAI_API_KEY is required when AI_MODE=openai.");
  }

  const context = retrieved
    .map(
      ({ chunk }, idx) =>
        `[${idx + 1}] faq_id=${chunk.faqId} category=${chunk.category}\nQuestion: ${chunk.question}\nAnswer: ${chunk.answer}`
    )
    .join("\n\n");

  const completion = await openai.chat.completions.create({
    model: config.chatModel,
    temperature: 0.2,
    messages: [
      {
        role: "system",
        content:
          "You are Beem Support AI. Answer using only the provided FAQ context. If the answer is not present, say you do not have enough information from the provided FAQs. Do not invent account, policy, fee, or eligibility details."
      },
      {
        role: "user",
        content: `User question:\n${question}\n\nFAQ context:\n${context}`
      }
    ]
  });

  const answer = completion.choices[0]?.message?.content?.trim();
  if (!answer) {
    throw new Error("LLM response was empty.");
  }
  return answer;
}

function generateGroundedAnswerLocal(question: string, retrieved: ScoredChunk[]): string {
  if (retrieved.length === 0) {
    return "I do not have enough information from the provided FAQs to answer that.";
  }

  const questionTokens = new Set(tokenize(question));
  const candidateSentences: Array<{ sentence: string; faqId: string; score: number }> = [];

  for (const { chunk } of retrieved.slice(0, 3)) {
    const sentences = chunk.answer.split(/(?<=[.!?])\s+/).filter(Boolean);
    for (const sentence of sentences) {
      const sentenceTokens = tokenize(sentence);
      const overlap = sentenceTokens.filter((token) => questionTokens.has(token)).length;
      const score = overlap + Math.min(0.3, sentenceTokens.length / 200);
      candidateSentences.push({ sentence, faqId: chunk.faqId, score });
    }
  }

  const best = candidateSentences
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((item) => item.sentence.trim())
    .filter((value, idx, arr) => value.length > 0 && arr.indexOf(value) === idx);

  if (best.length === 0) {
    return retrieved[0].chunk.answer;
  }

  return `${best.join(" ")} (Source-grounded from Beem FAQs)`;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 1);
}
